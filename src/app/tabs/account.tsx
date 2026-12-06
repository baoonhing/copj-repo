import { useAppStore } from "@/store/appStore";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Alert, Image, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const RANK_COLORS: Record<string, { text: string; bg: string }> = {
  "đồng": { text: "#B87333", bg: "#FDF3E7" },
  "bạc": { text: "#64748B", bg: "#F1F5F9" },
  "vàng": { text: "#eab308", bg: "#FEFCE8" },
  "kim cương": { text: "#0891B2", bg: "#ECFEFF" },
};

const menuGroups = [
  {
    title: "TÀI KHOẢN",
    items: [
      {
        label: "Thông tin cá nhân",
        icon: <Ionicons name="person-outline" size={22} color="#000" />,
        route: "/account/personal-info",
      },
    ],
  },
  {
    title: "CHUNG",
    items: [
      {
        label: "Thông báo",
        icon: <Ionicons name="notifications-outline" size={22} color="#000" />,
        route: "/account/notifications",
      },
      {
        label: "Bảo mật",
        icon: <Ionicons name="shield-checkmark-outline" size={22} color="#000" />,
        route: "/account/security",
      },
      {
        label: "Trung tâm trợ giúp",
        icon: <Ionicons name="help-circle" size={22} color="#000" />,
        route: "/account/help-center",
      },
      {
        label: "Quản lý rút tiền",
        icon: <Ionicons name="camera-outline" size={22} color="#000" />,
        route: "/account/withdrawal",
      },
      {
        label: "Giao diện",
        icon: <Ionicons name="phone-portrait-outline" size={22} color="#000" />,
        route: "/account/appearance",
      },
    ],
  },
  {
    title: "LỊCH SỬ",
    items: [
      {
        label: "Lịch sử công việc",
        icon: <Ionicons name="briefcase-outline" size={22} color="#000" />,
        route: "/account/job-history",
      },
    ],
  },
];

export default function AccountScreen() {
  const { account, logout } = useAppStore();
  const rankPalette = RANK_COLORS[account.rank] ?? RANK_COLORS["đồng"];

  const confirmLogout = () => {
    if (Platform.OS === "web") {
      logout();
      router.replace("/");
      return;
    }
    Alert.alert("Đăng xuất", "Bạn chắc chắn muốn đăng xuất?", [
      { text: "Hủy", style: "cancel" },
      {
        text: "Tiếp tục",
        style: "destructive",
        onPress: () => {
          logout();
          router.dismissTo("/");
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header Thông tin cá nhân */}
        <View style={styles.profile}>
          <Image
            source={{ uri: account.avatar }}
            style={styles.avatar}
          />
          <View style={styles.profileInfo}>
            <View style={styles.nameRow}>
              <Text style={styles.name}>{account.name}</Text>
              {account.verified && (
                <MaterialIcons name="verified" size={20} color="#1d9bf0" />
              )}
              <View style={[styles.rankBadge, { backgroundColor: rankPalette.bg }]}>
                <Text style={[styles.rankBadgeText, { color: rankPalette.text }]}>
                  Hạng {account.rank}
                </Text>
              </View>
            </View>
            <View style={styles.ratingRow}>
              <Ionicons name="star" size={14} color="#f59e0b" style={{ marginRight: 4 }} />
              <Text style={[styles.rating, { color: rankPalette.text }]}>
                {account.rating} ({account.rank})
              </Text>
              <Text style={styles.divider}>|</Text>
              <Text style={styles.ratingMeta}>Điểm tích lũy: {account.points}/100</Text>
            </View>
          </View>
        </View>

        {/* Các nhóm menu */}
        {menuGroups.map((group) => (
          <View key={group.title} style={styles.group}>
            <Text style={styles.groupTitle}>{group.title}</Text>
            <View style={styles.menuCard}>
              {group.items.map(({ label, icon, route }, index) => (
                <Pressable
                  key={label}
                  accessibilityRole="button"
                  onPress={() => router.push(route as any)}
                  style={[styles.menuItem, index > 0 && styles.itemBorder]}
                >
                  <View style={styles.iconContainer}>{icon}</View>
                  <Text style={styles.menuLabel}>{label}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ))}

        {/* Nút Đăng xuất */}
        <Pressable accessibilityRole="button" onPress={confirmLogout} style={styles.logout}>
          <Text style={styles.logoutText}>ĐĂNG XUẤT</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
  },
  profile: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 30,
    marginTop: 8,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#e5e7eb",
  },
  profileInfo: {
    marginLeft: 16,
    flex: 1,
    justifyContent: "center",
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 6,
  },
  rankBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  rankBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "capitalize",
  },
  name: {
    fontSize: 22,
    color: "#000000",
    fontWeight: "bold",
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  rating: {
    color: "#eab308",
    fontSize: 13,
    fontWeight: "600",
  },
  divider: {
    color: "#9ca3af",
    fontSize: 13,
    marginHorizontal: 6,
  },
  ratingMeta: {
    color: "#374151",
    fontSize: 12,
  },
  group: {
    marginBottom: 24,
  },
  groupTitle: {
    color: "#000000",
    fontWeight: "bold",
    fontSize: 15,
    marginBottom: 10,
    letterSpacing: 0.3,
  },
  menuCard: {
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 12,
    backgroundColor: "#ffffff",
    overflow: "hidden",
  },
  menuItem: {
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
  },
  iconContainer: {
    width: 26,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  itemBorder: {
    borderTopWidth: 1,
    borderTopColor: "#f3f4f6",
  },
  menuLabel: {
    flex: 1,
    color: "#000000",
    fontSize: 15,
    fontWeight: "500",
  },
  logout: {
    height: 50,
    borderRadius: 25,
    backgroundColor: "#e86d6d",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 10,
    marginBottom: 20,
  },
  logoutText: {
    color: "#000000",
    fontSize: 16,
    fontWeight: "bold",
    letterSpacing: 0.5,
  },
});
