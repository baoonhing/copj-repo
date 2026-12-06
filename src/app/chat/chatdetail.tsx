import { useAppStore } from '@/store/appStore';
import { Entypo, Feather, Ionicons, MaterialIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import type React from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const DEFAULT_AVATAR =
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop&crop=faces';

export default function ChatDetailScreen() {
  const { id, name, jobId } = useLocalSearchParams<{
    id?: string;
    name?: string;
    jobId?: string;
  }>();
  const { currentUserId, fetchChatThread, sendChatMessage, messageTick } = useAppStore();
  const peerId = Number(id || 0);
  const parsedJobId = jobId ? Number(jobId) : null;

  const [peerInfo, setPeerInfo] = useState<{ name: string; verified: boolean }>({
    name: name && name.trim() ? name.trim() : 'Người dùng',
    verified: false,
  });
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState<
    { id: string; text?: string; isMe: boolean; image?: any }[]
  >([]);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const loadThread = useCallback(async () => {
    if (!peerId || !currentUserId) return;
    try {
      const res = await fetchChatThread(peerId, parsedJobId);
      if (res.peer) {
        setPeerInfo({ name: res.peer.name, verified: res.peer.verified });
      }
      setMessages(
        res.messages.map((m) => ({
          id: String(m.id),
          text: m.content,
          isMe: m.sender_id === currentUserId,
        })),
      );
    } catch {
      // ignore load errors
    }
  }, [peerId, parsedJobId, currentUserId, fetchChatThread]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadThread();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadThread, messageTick]);

  const user = {
    name: peerInfo.name,
    verified: peerInfo.verified,
    avatar: DEFAULT_AVATAR,
  };

  const handleSend = async () => {
    const trimmed = message.trim();
    if (!trimmed || !peerId) return;
    setMessage('');
    try {
      await sendChatMessage({
        receiverId: peerId,
        jobId: parsedJobId,
        content: trimmed,
      });
      await loadThread();
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);
    } catch (err) {
      Alert.alert('Lỗi', (err as Error).message || 'Không thể gửi tin nhắn');
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Entypo name="chevron-left" size={28} color="black" />
        </TouchableOpacity>
        
        <Image 
          source={typeof user.avatar === 'string' ? { uri: user.avatar } : user.avatar} 
          style={styles.headerAvatar} 
        />
        
        <View style={styles.headerInfo}>
          <View style={styles.nameRow}>
            <Text style={styles.headerName}>{user.name}</Text>
            {user.verified && (
              <MaterialIcons name="verified" size={16} color="#1d9bf0" style={styles.verifiedIcon} />
            )}
          </View>
          <View style={styles.statusRow}>
            <MaterialIcons name="lock" size={12} color="#8e8e93" />
            <Text style={styles.statusText}>Ẩn SĐT</Text>
          </View>
        </View>

        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.actionIcon}>
            <Feather name="phone" size={22} color="black" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionIcon}>
            <Feather name="video" size={22} color="black" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionIcon}>
            <Entypo name="dots-three-horizontal" size={22} color="black" />
          </TouchableOpacity>
        </View>
      </View>

      <KeyboardAvoidingView 
        style={styles.keyboardAvoid} 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.chatContainer}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        >
          {/* Thông báo điều khoản */}
          <View style={styles.noticeBox}>
            <MaterialIcons name="security" size={16} color="black" style={styles.noticeIcon} />
            <Text style={styles.noticeText}>
              Co-work ghi nhận thỏa thuận tại khung chat này để bảo vệ quyền lợi nếu xảy ra tranh chấp
            </Text>
          </View>

          <Text style={styles.recipientBanner}>
            Cuộc trò chuyện với <Text style={styles.recipientBannerName}>{user.name}</Text>
          </Text>

          {/* Hiển thị danh sách tin nhắn tự động */}
          {messages.map((msg, index) => {
            if (msg.isMe) {
              return (
                <View key={msg.id} style={styles.messageRowRight}>
                  {msg.image ? (
                    <Image
                      source={typeof msg.image === 'string' ? { uri: msg.image } : msg.image}
                      style={styles.messageImage}
                    />
                  ) : (
                    <View style={styles.bubbleRight}>
                      <Text style={styles.textRight}>{msg.text}</Text>
                    </View>
                  )}
                </View>
              );
            } else {
              // Kiểm tra xem tin nhắn đầu/cuối của khối để hiện tên và avatar
              const isFirstInBlock = index === 0 || messages[index - 1].isMe;
              const isLastInBlock = index === messages.length - 1 || messages[index + 1].isMe;
              return (
                <View key={msg.id}>
                  {isFirstInBlock && (
                    <Text style={styles.senderName}>{user.name}</Text>
                  )}
                  <View style={styles.messageRowLeft}>
                    {isLastInBlock ? (
                      <Image 
                        source={typeof user.avatar === 'string' ? { uri: user.avatar } : user.avatar} 
                        style={styles.messageAvatar} 
                      />
                    ) : (
                      <View style={styles.messageAvatarPlaceholder} />
                    )}
                    {msg.image ? (
                      <Image
                        source={typeof msg.image === 'string' ? { uri: msg.image } : msg.image}
                        style={styles.messageImage}
                      />
                    ) : (
                      <View style={styles.bubbleLeft}>
                        <Text style={styles.textLeft}>{msg.text}</Text>
                      </View>
                    )}
                  </View>
                </View>
              );
            }
          })}

        </ScrollView>

        {/* Thanh nhập tin nhắn */}
        <View style={styles.inputContainer}>
          <View style={styles.inputBox}>
            <TextInput
              style={styles.input}
              placeholder="Gửi tin nhắn..."
              placeholderTextColor="#8e8e93"
              value={message}
              onChangeText={setMessage}
              onSubmitEditing={handleSend} // Hỗ trợ ấn nút Enter/Send trên bàn phím
              returnKeyType="send"
            />
            {message.trim().length > 0 ? (
              <TouchableOpacity style={styles.inputIcon} onPress={handleSend}>
                <Ionicons name="send" size={20} color="#208AEF" />
              </TouchableOpacity>
            ) : (
              <>
                <TouchableOpacity style={styles.inputIcon}>
                  <Feather name="mic" size={20} color="#8e8e93" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.inputIcon}>
                  <Feather name="smile" size={20} color="#8e8e93" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.inputIcon}>
                  <Feather name="image" size={20} color="#8e8e93" />
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f2f2f2',
  },
  backButton: {
    padding: 5,
  },
  headerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginHorizontal: 10,
  },
  headerInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000',
  },
  verifiedIcon: {
    marginLeft: 4,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  statusText: {
    fontSize: 12,
    color: '#8e8e93',
    marginLeft: 4,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionIcon: {
    marginLeft: 15,
  },
  keyboardAvoid: {
    flex: 1,
  },
  chatContainer: {
    padding: 15,
    paddingBottom: 20,
  },
  noticeBox: {
    flexDirection: 'row',
    backgroundColor: '#e5e7eb',
    borderRadius: 12,
    padding: 12,
    marginBottom: 20,
    marginHorizontal: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#9ca3af',
  },
  noticeIcon: {
    marginRight: 6,
  },
  noticeText: {
    fontSize: 13,
    color: '#000',
    lineHeight: 18,
    fontWeight: '500',
    flexShrink: 1,
    textAlign: 'center',
  },
  recipientBanner: {
    textAlign: 'center',
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 14,
  },
  recipientBannerName: {
    color: '#111827',
    fontWeight: '700',
  },
  senderName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
    marginLeft: 38,
    marginBottom: 4,
  },
  messageRowRight: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 10,
  },
  bubbleRight: {
    backgroundColor: '#000000',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    maxWidth: '75%',
  },
  textRight: {
    color: '#ffffff',
    fontSize: 15,
    lineHeight: 20,
  },
  messageRowLeft: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    marginBottom: 10,
    alignItems: 'flex-end',
  },
  messageAvatarPlaceholder: {
    width: 28,
    marginRight: 8,
  },
  messageAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    marginRight: 8,
  },
  bubbleLeft: {
    backgroundColor: '#f2f2f7',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    maxWidth: '75%',
  },
  messageImage: {
    width: 200,
    height: 200,
    borderRadius: 16,
    backgroundColor: '#f3f4f6',
   },
  textLeft: {
    color: '#000000',
    fontSize: 15,
    lineHeight: 20,
  },
  inputContainer: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#f2f2f2',
    backgroundColor: '#fff',
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e5e5ea',
    borderRadius: 24,
    paddingHorizontal: 15,
    height: 48,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: '#000',
    height: '100%',
  },
  inputIcon: {
    marginLeft: 12,
  },
});
