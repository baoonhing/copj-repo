import { AccountPage } from "@/components/account/AccountPage";
import { API_BASE_URL, getCurrentUser } from "@/config/api";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

type NotiItem = {
  id: number;
  job_id: number | null;
  type: string;
  title: string;
  content: string;
  is_read: boolean;
  created_at: string;
};

export default function NotificationsScreen() {
  const [items, setItems] = useState<NotiItem[]>([]);

  useFocusEffect(
    useCallback(() => {
      const user = getCurrentUser();
      if (!user?.id) {
        setItems([]);
        return;
      }
      fetch(`${API_BASE_URL}/api/notifications/user/${user.id}`)
        .then((res) => res.json())
        .then((rows) => {
          if (Array.isArray(rows)) setItems(rows);
        })
        .catch(() => {});
    }, [])
  );

  // Nhóm thông báo theo ngày (dd/mm/yyyy)
  const grouped = items.reduce<Record<string, NotiItem[]>>((acc, item) => {
    const d = new Date(item.created_at);
    const dateKey = isNaN(d.getTime())
      ? "Hôm nay"
      : `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
    if (!acc[dateKey]) acc[dateKey] = [];
    acc[dateKey].push(item);
    return acc;
  }, {});

  const handlePressNoti = (item: NotiItem) => {
    fetch(`${API_BASE_URL}/api/notifications/${item.id}/read`, { method: "PUT" }).catch(() => {});
    setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, is_read: true } : x)));
    if (item.job_id) {
      router.push({
        pathname: "/ChitietCV",
        params:
          item.type === "request_feedback"
            ? { id: String(item.job_id), openFeedback: "1" }
            : { id: String(item.job_id) },
      } as never);
    }
  };

  return (
    <AccountPage title="Thông báo" subtitle="Cập nhật mới nhất về công việc và đánh giá của bạn.">
      {Object.keys(grouped).length === 0 ? (
        <Text style={styles.empty}>Bạn chưa có thông báo nào.</Text>
      ) : (
        Object.entries(grouped).map(([dateLabel, list]) => (
          <View key={dateLabel} style={{ marginBottom: 16 }}>
            <Text style={styles.dateHeader}>{dateLabel}</Text>
            {list.map((item) => {
              const d = new Date(item.created_at);
              const timeStr = isNaN(d.getTime())
                ? ""
                : `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => handlePressNoti(item)}
                  style={[styles.card, !item.is_read && styles.unreadCard]}
                >
                  <View style={styles.cardHeader}>
                    <Ionicons
                      name={item.type === "request_feedback" ? "star" : "notifications"}
                      size={18}
                      color={item.is_read ? "#6b7280" : "#2E9E00"}
                    />
                    <Text style={styles.title}>{item.title}</Text>
                    <Text style={styles.time}>{timeStr}</Text>
                  </View>
                  <Text style={styles.content}>{item.content}</Text>
                </Pressable>
              );
            })}
          </View>
        ))
      )}
    </AccountPage>
  );
}

const styles = StyleSheet.create({
  dateHeader: { fontSize: 13, fontWeight: "700", color: "#374151", marginBottom: 8 },
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    padding: 12,
    marginBottom: 8,
  },
  unreadCard: { backgroundColor: "#f0fdf4", borderColor: "#86efac" },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 4 },
  title: { fontSize: 14, fontWeight: "700", color: "#111", flex: 1 },
  time: { fontSize: 12, color: "#6b7280" },
  content: { fontSize: 13, color: "#4b5563", lineHeight: 18 },
  empty: { textAlign: "center", color: "#888", marginTop: 40, fontSize: 14 },
});
