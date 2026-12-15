import { AccountPage } from "@/components/account/AccountPage";
import { API_BASE_URL, getCurrentUser } from "@/config/api";
import { router, useFocusEffect } from "expo-router";
import { BriefcaseBusiness, CheckCircle2, Clock3, UserCheck } from "lucide-react-native";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

type PostedItem = {
  id: string;
  title: string;
  type: string;
  date: string;
  price: string;
  statusLabel: string;
};

const FILTERS = [
  "Tất cả",
  "Chưa có người nhận",
  "Đã có người nhận",
  "Đang thực hiện",
  "Đã hoàn thành",
];

const mapStatusLabel = (status?: string) => {
  if (status === "done") return "Đã hoàn thành";
  if (status === "doing" || status === "pending_confirm") return "Đang thực hiện";
  if (status === "accepted") return "Đã có người nhận";
  return "Chưa có người nhận";
};

export default function PostedHistoryScreen() {
  const [filter, setFilter] = useState("Tất cả");
  const [jobs, setJobs] = useState<PostedItem[]>([]);

  useFocusEffect(
    useCallback(() => {
      const user = getCurrentUser();
      if (!user?.id) {
        setJobs([]);
        return;
      }
      fetch(`${API_BASE_URL}/api/jobs/user/${user.id}`)
        .then((res) => res.json())
        .then((rows) => {
          if (!Array.isArray(rows)) return;
          const mapped: PostedItem[] = rows.map((r: any) => ({
            id: String(r.id),
            title: r.title,
            type: r.job_type || "Công việc",
            date: r.created_at
              ? new Date(r.created_at).toLocaleString("vi-VN", {
                  hour: "2-digit",
                  minute: "2-digit",
                  day: "2-digit",
                  month: "2-digit",
                  year: "numeric",
                })
              : r.time_option || "Hôm nay",
            price: `${Number(r.reward || 0).toLocaleString("vi-VN")}đ`,
            statusLabel: mapStatusLabel(r.status),
          }));
          setJobs(mapped);
        })
        .catch(() => {});
    }, [])
  );

  const shown = jobs.filter((job) => filter === "Tất cả" || job.statusLabel === filter);

  return (
    <AccountPage
      title="Lịch sử đăng việc"
      subtitle="Theo dõi toàn bộ công việc bạn đã đăng theo từng trạng thái."
    >
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 15 }}>
        <View style={styles.filters}>
          {FILTERS.map((item) => (
            <Pressable
              key={item}
              onPress={() => setFilter(item)}
              style={[styles.filter, filter === item && styles.selected]}
            >
              <Text style={[styles.filterText, filter === item && styles.selectedText]}>{item}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>

      {shown.map((job) => {
        const done = job.statusLabel === "Đã hoàn thành";
        const accepted = job.statusLabel === "Đã có người nhận";
        const doing = job.statusLabel === "Đang thực hiện";
        const Icon = done ? CheckCircle2 : accepted ? UserCheck : Clock3;
        const color = done ? "#329964" : accepted ? "#2563eb" : doing ? "#be8521" : "#6b7280";

        return (
          <Pressable
            key={job.id}
            style={styles.card}
            onPress={() => router.push({ pathname: "/ChitietCV", params: { id: job.id } } as never)}
          >
            <View style={styles.cardTop}>
              <View style={styles.icon}>
                <BriefcaseBusiness size={18} color="#e96d70" />
              </View>
              <Text style={styles.category}>{job.type}</Text>
              <View style={styles.status}>
                <Icon size={14} color={color} />
                <Text style={[styles.statusText, { color }]}>{job.statusLabel}</Text>
              </View>
            </View>
            <Text style={styles.title}>{job.title}</Text>
            <View style={styles.bottom}>
              <Text style={styles.date}>{job.date}</Text>
              <Text style={styles.price}>{job.price}</Text>
            </View>
          </Pressable>
        );
      })}

      {shown.length === 0 ? (
        <Text style={styles.empty}>Chưa có công việc nào ở mục này.</Text>
      ) : null}
    </AccountPage>
  );
}

const styles = StyleSheet.create({
  filters: { flexDirection: "row", gap: 7 },
  filter: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#e5e5e5",
    backgroundColor: "#fff",
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  selected: { backgroundColor: "#282828", borderColor: "#282828" },
  filterText: { fontSize: 12, color: "#555" },
  selectedText: { color: "#fff", fontWeight: "600" },
  card: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#eee",
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  cardTop: { flexDirection: "row", alignItems: "center", marginBottom: 10 },
  icon: {
    width: 31,
    height: 31,
    borderRadius: 10,
    backgroundColor: "#fff0f0",
    alignItems: "center",
    justifyContent: "center",
  },
  category: { fontSize: 13, fontWeight: "600", color: "#333", marginLeft: 10, flex: 1 },
  status: { flexDirection: "row", alignItems: "center", gap: 4 },
  statusText: { fontSize: 12, fontWeight: "600" },
  title: { fontSize: 15, fontWeight: "700", color: "#111", marginBottom: 10 },
  bottom: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  date: { fontSize: 12, color: "#888" },
  price: { fontSize: 14, fontWeight: "700", color: "#2E9E00" },
  empty: { textAlign: "center", color: "#888", marginTop: 30, fontSize: 14 },
});
