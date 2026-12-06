import { useAppStore } from '@/store/appStore';
import { Entypo, Ionicons, MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  FlatList,
  Image,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const DEFAULT_AVATAR =
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop&crop=faces';

function formatShortTime(iso?: string): string {
  if (!iso) return '';
  const ts = new Date(iso).getTime();
  if (!Number.isFinite(ts)) return '';
  const mins = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

export default function ChatListScreen() {
  const { conversations, refreshConversations } = useAppStore();
  const [search, setSearch] = useState('');
  const [readIds, setReadIds] = useState<Record<string, boolean>>({});
  const [refreshing, setRefreshing] = useState(false);

  const chats = conversations.map((c) => ({
    id: c.id,
    peerId: c.peerId,
    jobId: c.jobId,
    name: c.name,
    verified: c.verified,
    time: formatShortTime(c.createdAt),
    lastMessage: c.fromMe ? `Bạn: ${c.lastMessage}` : c.lastMessage,
    online: true,
    hasUnreadDot: !c.fromMe && !readIds[c.id],
    avatar: DEFAULT_AVATAR,
    attachment: undefined,
    disableChat: false,
  }));

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshConversations();
    } finally {
      setRefreshing(false);
    }
  };

  const handlePressChat = (id: string) => {
    const selectedPerson = chats.find((chat) => chat.id === id);
    if (!selectedPerson || selectedPerson.disableChat) return;

    setReadIds((prev) => ({ ...prev, [id]: true }));
    router.push({
      pathname: '/chat/chatdetail',
      params: {
        id: String(selectedPerson.peerId),
        name: selectedPerson.name,
        ...(selectedPerson.jobId ? { jobId: String(selectedPerson.jobId) } : {}),
      },
    } as any);
  };

  const renderItem = ({ item }: { item: any }) => (
    <TouchableOpacity 
      style={styles.chatItem} 
      activeOpacity={0.7}
      onPress={() => handlePressChat(item.id)}
    >
      {/* Unread Dot */}
      <View style={styles.unreadDotContainer}>
        {item.hasUnreadDot && <View style={styles.unreadDot} />}
      </View> 

      {/* Avatar */}
      <View style={styles.avatarContainer}>
        <Image 
          source={typeof item.avatar === 'string' ? { uri: item.avatar } : item.avatar} 
          style={styles.avatar} 
        />
        {item.online && <View style={styles.onlineDot} />}
      </View>

      {/* Content */}
      <View style={styles.chatContent}>
        <View style={styles.chatHeader}>
          <View style={styles.nameContainer}>
            <Text style={styles.name} numberOfLines={1}>
              {item.name}
            </Text>
            {item.verified && (
              <MaterialIcons
                name="verified"
                size={16}
                color="#1d9bf0"
                style={styles.verifiedIcon}
              />
            )}
          </View>
          <Text style={styles.time}>{item.time}</Text>
        </View>
        <View style={styles.messageRow}>
          <Text 
            style={[
              styles.lastMessage, 
              item.hasUnreadDot && { fontWeight: 'bold', color: '#000' }
            ]} 
            numberOfLines={1}
          >
            {item.lastMessage}
          </Text>
        </View>
      </View>

      {/* Attachment */}
      {item.attachment && (
        <Image 
          source={typeof item.attachment === 'string' ? { uri: item.attachment } : item.attachment} 
          style={styles.attachment} 
        />
      )}
    </TouchableOpacity>
  );

  // Lọc danh sách dựa trên từ khóa tìm kiếm (search)
  const filteredChats = chats.filter((chat) => 
    chat.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Tin nhắn</Text>
        <TouchableOpacity>
          <Entypo name="dots-three-horizontal" size={24} color="black" />
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#8e8e93" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Tìm kiếm tin nhắn"
          placeholderTextColor="#8e8e93"
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <FlatList
        data={filteredChats}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        ListEmptyComponent={
          <Text style={{ textAlign: 'center', color: '#8e8e93', marginTop: 40 }}>
            Chưa có cuộc trò chuyện nào. Hãy nhận việc hoặc nhắn tin với người đăng!
          </Text>
        }
      />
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 15,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#000',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f2f2f7',
    borderRadius: 20,
    marginHorizontal: 20,
    paddingHorizontal: 12,
    height: 44,
    marginBottom: 20,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#000',
    height: '100%',
  },
  listContent: {
    paddingHorizontal: 5,
    paddingBottom: 100,

  },
  chatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingLeft: 4, 
    paddingRight: 16,
  },
  unreadDotContainer: {
    width: 11, 
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ff2d55',
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 12,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#e1e1e1',
  },
  onlineDot: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#34c759',
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  chatContent: {
    flex: 1,
    justifyContent: 'center',
  },
  chatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  nameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
  },
  verifiedIcon: {
    marginLeft: 4,
  },
  time: {
    fontSize: 14,
    color: '#8e8e93',
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  lastMessage: {
    fontSize: 14,
    color: '#8e8e93',
    flex: 1,
  },
  attachment: {
    width: 44,
    height: 44,
    borderRadius: 8,
    marginLeft: 10,
  },
});
