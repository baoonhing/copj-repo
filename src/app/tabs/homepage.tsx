import { API_BASE_URL, getCurrentUser } from "@/config/api";
import { getRatingInfo } from "@/utils/ratingRank";
import { formatTimeAgo } from "@/utils/timeAgo";
import { FontAwesome6, Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import {
  Broom,
  CircleArrowRight,
  CircleEllipsis,
  Package,
  PawPrint,
  Siren,
} from "lucide-react-native";
import { useCallback, useRef, useState } from "react";
import {
  Animated,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
const task = [
  {
    id: "1",
    category: "Urgency",
    tag: "Khẩn cấp - trước 15g00",
    price: "30.000đ",
    title: "Nhận hàng Shopee cổng sau KTX khu B",
    desc: "Cần một bạn lấy giúp mình đơn hàng shopee 3017 mang lên trước phòng 409 tòa D4.",
    user: "Phương Vy",
    rating: "4.9 (vàng)",
    distance: "250m",
  },
  {
    id: "2",
    category: "Pet",
    tag: "16g00 - 22/12/2026",
    time: "20m ago",
    price: "150.000đ",
    title: "Dắt cún đi dạo tại công viên KTX",
    desc: "Bé Poodle nhà mình cần đi dạo tầm 30-45 phút quanh Làng Đại học.",
    user: "Minh Anh",
    rating: "5.0",
    distance: "500 m",
  },
  {
    id: "3",
    category: "Moving",
    tag: "8h00 - 15/11/2026",
    time: "33m ago",
    price: "75.000đ/h",
    title: "Phụ chuyển phòng trọ",
    desc: "Vì đồ đạc trong phòng nhiều, mình cần 1 bạn hỗ trợ dọn phòng trọ.",
    user: "Nguyễn Thùy",
    rating: "5.0 (kim cương)",
    distance: "1 km",
  },
  {
    id: "4",
    category: "Cleaning",
    tag: "12g00 - 17/11/2026",
    time: "39m ago",
    price: "120.000đ/h",
    title: "Phụ tìm người dọn vệ sinh căn hộ",
    desc: "Tìm 1 bạn hỗ trợ dọn vệ sinh nhà ở, yêu cầu kỹ tính, gọn gàng và sạch sẽ.",
    user: "Bảo Nhi",
    rating: "5.0 (kim cương)",
    distance: "3 km",
  },
];

// ===== Chế độ "Đăng việc làm" =====
// Đổi đường dẫn nếu file nằm chỗ khác trong app/
const POST_ROUTES = {
  postJob: "/dangvclam", // dangvclam.tsx - màn Đăng việc
  jobDetail: "/ChitietCV", // ChitietCV.tsx - chi tiết công việc
};

type PostedStatus = "recruiting" | "accepted" | "doing" | "pending_confirm" | "done";

type PostedJob = {
  id: string;
  title: string;
  price: string;
  time: string;
  postedAgo: string;
  urgent?: boolean;
  status: PostedStatus;
  taskerAvatar?: any;
  workerName?: string;
  workerVerified?: boolean;
  workerRating?: string;
  workerRatingColor?: string;
};

const POSTED_JOBS: PostedJob[] = [
  {
    id: "p1",
    title: "Nhận hàng Shopee ở cổng sau KTX khu B",
    price: "30.000đ",
    time: "KHẨN CẤP - trước 15h00",
    postedAgo: "12m ago",
    urgent: true,
    status: "recruiting",
  },
  {
    id: "p2",
    title: "Nhận giúp tài liệu photo và giao cho mình",
    price: "27.000đ",
    time: "14h00 - 17/09/2026",
    postedAgo: "12h ago",
    status: "accepted",
    taskerAvatar: require("@/assets/images/Vy.png"),
  },
  {
    id: "p3",
    title: "Hỗ trợ chuyển phòng tòa D4 KTX khu B",
    price: "80.000đ",
    time: "9h00 - 29/08/2026",
    postedAgo: "1 day ago",
    status: "done",
    taskerAvatar: require("@/assets/images/Trâm.png"),
  },
];

const POSTED_STATUS: Record<PostedStatus, { label: string; bg: string; color: string }> = {
  recruiting: { label: "Đang tuyển...", bg: "#E8D77A", color: "#444444" },
  accepted: { label: "Có tasker nhận", bg: "#B7D0FF", color: "#1F3F8F" },
  doing: { label: "Đang thực hiện", bg: "#FFE4B5", color: "#9A5B00" },
  pending_confirm: { label: "Chờ xác nhận", bg: "#E9D5FF", color: "#6B21A8" },
  done: { label: "Hoàn thành", bg: "#C9F7B8", color: "#1C5A10" },
};

const TRUSTED_TASKERS = [
  {
    id: "t1",
    name: "Bảo Nhi",
    rating: "5.0",
    rank: "kim cương",
    avatar: require("@/assets/images/Nhi.png") as any,
    months: "3m",
    diamond: true,
    online: false,
  },
  {
    id: "t2",
    name: "Anh Minh",
    rating: "4.8",
    rank: "Bạc",
    avatar:
      "https://theselfishmeme.co.uk/wp-content/uploads/2025/11/anh-avatar-zalo-mac-dinh-cute-2.webp" as any,
    months: "",
    diamond: false,
    online: true,
  },
];

const toSource = (img: any) => (typeof img === "string" ? { uri: img } : img);

export default function SwitchMode() {
  const [selected, setSelected] = useState(0);
  const slideX = useRef(new Animated.Value(0)).current;
  const [selectedCategory, setCategory] = useState<string>("All");
  const [priceModalOpen, setPriceModalOpen] = useState(false);
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [appliedMin, setAppliedMin] = useState<number | null>(null);
  const [appliedMax, setAppliedMax] = useState<number | null>(null);
  const [distanceModalOpen, setDistanceModalOpen] = useState(false);
  const [customDistance, setCustomDistance] = useState("");
  const [maxDistanceKm, setMaxDistanceKm] = useState<number | null>(null);

  const parseDistanceKm = (raw?: string | number | null): number | null => {
    if (raw == null) return null;
    if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
    const text = String(raw).trim().toLowerCase();
    const match = text.match(/([\d.,]+)/);
    if (!match) return null;
    const num = Number(match[1].replace(",", "."));
    if (!Number.isFinite(num)) return null;
    if (text.includes("km")) return num;
    if (text.includes("m")) return num / 1000;
    return num;
  };

  const handlePress = (index: number) => {
    setSelected(index);
    Animated.spring(slideX, {
      toValue: index === 0 ? 0 : 1,
      useNativeDriver: true,
    }).start();
  };
  const [openJobs, setOpenJobs] = useState<any[]>([]);
  const mapJobTypeToCategory = (type?: string) => {
    if (type === "Khẩn cấp") return "Urgency";
    if (type === "Thú cưng") return "Pet";
    if (type === "Dọn dẹp") return "Cleaning";
    if (type === "Chuyển đồ") return "Moving";
    return "More";
  };
  const displayTask = openJobs.filter((t) => {
    const matchCategory = selectedCategory === "All" || t.category === selectedCategory;
    const matchMin = appliedMin === null || t.rewardNumber >= appliedMin;
    const matchMax = appliedMax === null || t.rewardNumber <= appliedMax;
    const matchDistance = maxDistanceKm === null || (t.distanceKm !== null && t.distanceKm <= maxDistanceKm);
    return matchCategory && matchMin && matchMax && matchDistance;
  });

  // Chế độ Đăng việc làm
  const [postSearch, setPostSearch] = useState("");
  const [postedJobs, setPostedJobs] = useState<PostedJob[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useFocusEffect(
    useCallback(() => {
      // 1. Tải danh sách việc đang tuyển thật từ SQL Server (cho tab Tìm việc)
      fetch(`${API_BASE_URL}/api/jobs`)
        .then((res) => res.json())
        .then((rows) => {
          if (!Array.isArray(rows)) return;
          const mappedOpen = rows.map((row: any) => ({
            id: String(row.id),
            category: mapJobTypeToCategory(row.job_type),
            tag: `${row.job_type || "Công việc"} - ${row.time_option || "Linh hoạt"}`,
            rewardNumber: Number(row.reward || 0),
            price: `${Number(row.reward || 0).toLocaleString("vi-VN")}đ`,
            title: row.title,
            desc: row.description || "Không có mô tả thêm.",
            name: row.poster_name || "Người dùng",
            user: row.poster_name || "Người dùng",
            rating: getRatingInfo(row.poster_rating).label,
            ratingColor: getRatingInfo(row.poster_rating).color,
            distance: row.distance || "",
            distanceKm: parseDistanceKm(row.distance_km ?? row.distance),
            time: formatTimeAgo(row.created_at),
            verified: Boolean(row.poster_cccd && String(row.poster_cccd).trim() !== ""),
          }));
          setOpenJobs(mappedOpen);
        })
        .catch(() => {});

      // 2. Tải lịch sử đăng việc và thông báo chưa đọc của tài khoản đang đăng nhập
      const user = getCurrentUser();
      if (!user?.id) {
        setPostedJobs([]);
        setUnreadCount(0);
        return;
      }
      fetch(`${API_BASE_URL}/api/notifications/user/${user.id}`)
        .then((res) => res.json())
        .then((rows) => {
          if (Array.isArray(rows)) {
            setUnreadCount(rows.filter((n: any) => !n.is_read).length);
          }
        })
        .catch(() => {});
      fetch(`${API_BASE_URL}/api/jobs/user/${user.id}`)
        .then((res) => res.json())
        .then((rows) => {
          if (!Array.isArray(rows)) return;
          const mapped: PostedJob[] = rows.map((row: any) => {
            const wRating = getRatingInfo(row.worker_rating);
            return {
              id: String(row.id),
              title: row.title,
              price: `${Number(row.reward).toLocaleString("vi-VN")}đ`,
              time: row.time_option || "Mới đăng",
              postedAgo: row.job_type || "Công việc",
              urgent: row.job_type === "Khẩn cấp",
              status:
                row.status === "done"
                  ? "done"
                  : row.status === "pending_confirm"
                    ? "pending_confirm"
                    : row.status === "doing"
                      ? "doing"
                      : row.status === "accepted"
                        ? "accepted"
                        : "recruiting",
              workerName: row.worker_name || undefined,
              workerVerified: Boolean(row.worker_cccd && String(row.worker_cccd).trim() !== ""),
              workerRating: wRating.label,
              workerRatingColor: wRating.color,
            };
          });
          setPostedJobs(mapped);
        })
        .catch(() => {});
    }, [])
  );
  const visiblePosted = postedJobs
    .filter((j) =>
      j.title.toLowerCase().includes(postSearch.trim().toLowerCase()),
    )
    .sort((a, b) => Number(a.status === "done") - Number(b.status === "done"));
  const handleDeletePosted = (id: string) => {
    setPostedJobs((prev) => prev.filter((j) => j.id !== id));
    if (/^\d+$/.test(id)) {
      fetch(`${API_BASE_URL}/api/jobs/${id}`, { method: "DELETE" }).catch(() => {});
    }
  };
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.switchmodeButton}>
        <Animated.View
          style={[
            styles.slider,
            {
              transform: [
                {
                  translateX: slideX.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, 170],
                  }),
                },
              ],
            },
          ]}
        />
        <TouchableOpacity style={styles.tab} onPress={() => handlePress(0)}>
          <Text style={[styles.text, selected === 0 && styles.activeText]}>
            Tìm việc làm
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.tab} onPress={() => handlePress(1)}>
          <Text style={[styles.textD, selected === 1 && styles.activeText]}>
            Đăng việc làm
          </Text>
        </TouchableOpacity>
      </View>
      {selected === 0 ? (
        <>
          <View style={styles.search}>
            <TouchableOpacity
              style={styles.findtaskButton}
              activeOpacity={0.8}
              onPress={() => router.push("/search-task" as never)}
            >
              <View style={{ marginRight: 4, marginLeft: 12 }}>
                <Ionicons name="search-outline" size={24} color="#828282" />
              </View>

              <Text style={{ color: "#828282", paddingLeft: 12, fontSize: 14 }}>
                Bạn muốn tìm task?
              </Text>

              <View style={styles.iconContainer}>
                <FontAwesome6 name="location-dot" size={24} color="#828282" />
              </View>
            </TouchableOpacity>

            <View style={{ marginLeft: 12 }}>
              <TouchableOpacity onPress={() => router.push("/account/notifications" as never)} style={{ position: "relative" }}>
                <Ionicons name="notifications-outline" size={35} color="black" />
                {unreadCount > 0 && (
                  <View style={{ position: "absolute", top: -2, right: -4, backgroundColor: "#ef4444", borderRadius: 10, minWidth: 18, height: 18, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 }}>
                    <Text style={{ color: "#fff", fontSize: 11, fontWeight: "700" }}>{unreadCount}</Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView horizontal style={{ flexGrow: 0 }}>
            <View style={styles.filter}>
              <View style={styles.filterButton}>
                <Ionicons
                  name="heart-outline"
                  size={24}
                  style={{
                    marginTop: 5,
                    marginLeft: 4,
                    marginRight: 5,
                  }}
                />
                <Text
                  style={{
                    fontFamily: "Inter",
                    fontSize: 14,
                    textAlign: "center",
                    paddingTop: 5,
                  }}
                >
                  Loại task
                </Text>
              </View>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setDistanceModalOpen(true)}
                style={[
                  styles.FilterButtonKC,
                  maxDistanceKm !== null && {
                    backgroundColor: "#000000",
                    borderColor: "#000000",
                  },
                ]}
              >
                <Ionicons
                  name="map-outline"
                  size={20}
                  color={maxDistanceKm !== null ? "#ffffff" : "#000000"}
                />
                <Text
                  numberOfLines={1}
                  style={{
                    fontFamily: "Inter",
                    fontSize: 13,
                    textAlign: "center",
                    color: maxDistanceKm !== null ? "#ffffff" : "#000000",
                  }}
                >
                  {maxDistanceKm !== null
                    ? maxDistanceKm < 1
                      ? `≤ ${Math.round(maxDistanceKm * 1000)} m`
                      : `≤ ${maxDistanceKm} km`
                    : "Khoảng cách"}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setPriceModalOpen(true)}
                style={[
                  styles.filterButton,
                  (appliedMin !== null || appliedMax !== null) && {
                    backgroundColor: "#000000",
                    borderColor: "#000000",
                  },
                ]}
              >
                <Ionicons
                  name="cash-outline"
                  size={24}
                  color={appliedMin !== null || appliedMax !== null ? "#ffffff" : "#000000"}
                  style={{
                    marginTop: 5,
                    marginLeft: 4,
                  }}
                />
                <Text
                  style={{
                    fontFamily: "Inter",
                    fontSize: 14,
                    textAlign: "center",
                    paddingTop: 5,
                    marginLeft: 10,
                    marginRight: 4,
                    color: appliedMin !== null || appliedMax !== null ? "#ffffff" : "#000000",
                  }}
                >
                  Thù lao
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
          <ScrollView>
            <View
              style={{
                width: "99%",
                marginTop: 12,
                borderRadius: 20,
                overflow: "hidden",
              }}
            >
              <Image
                source={require("@/assets/images/18-pro-iphone.png")}
                style={styles.AdButton}
                resizeMode="cover"
              />
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 14 }}>
              <View style={[styles.categoriesRow, { gap: 8, paddingHorizontal: 2 }]}>
                {[
                  { key: "All", label: "All", renderIcon: (c: string) => <Ionicons name="apps" size={28} color={c} /> },
                  { key: "Urgency", label: "Urgency", renderIcon: (c: string) => <Siren color={c} size={30} /> },
                  { key: "Pet", label: "Pet", renderIcon: (c: string) => <PawPrint color={c} size={28} /> },
                  { key: "Cleaning", label: "Cleaning", renderIcon: (c: string) => <Broom color={c} size={28} /> },
                  { key: "Moving", label: "Moving", renderIcon: (c: string) => <Package color={c} size={28} /> },
                  { key: "More", label: "More", renderIcon: (c: string) => <CircleEllipsis color={c} size={28} /> },
                ].map((cat) => {
                  const active = selectedCategory === cat.key;
                  return (
                    <TouchableOpacity
                      key={cat.key}
                      activeOpacity={0.8}
                      onPress={() => setCategory(cat.key)}
                      style={[
                        styles.categoryItem,
                        {
                          paddingVertical: 10,
                          paddingHorizontal: 12,
                          borderRadius: 14,
                          minWidth: 66,
                        },
                        active && { backgroundColor: "#000000" },
                      ]}
                    >
                      {cat.renderIcon(active ? "#ffffff" : "#000000")}
                      <Text style={[styles.categoryText, active && { color: "#ffffff", fontWeight: "700" }]}>
                        {cat.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>
            <View style={styles.KhamPha}>
              <Text
                style={{ color: "black", fontSize: 17, fontFamily: "Inter" }}
              >
                Khám phá
              </Text>
              <CircleArrowRight
                size={23}
                style={{
                  marginLeft: 12,
                  marginTop: 4,
                }}
              />
            </View>

            <View style={styles.cardListContainer}>
              {displayTask.length > 0 ? (
                displayTask.map((item) => (
                  <TouchableOpacity
                    key={item.id}
                    activeOpacity={0.8}
                    onPress={() =>
                      router.push({
                        pathname: "/ChitietCV",
                        params: { id: item.id },
                      })
                    }
                  >
                    <View style={styles.card}>
                      <View style={styles.cardHeader}>
                        <View style={styles.badgeWrapper}>
                          <Text style={styles.badgeText}>{item.tag}</Text>
                        </View>
                        <Text style={styles.cardTime}>{item.time}</Text>
                        <View style={styles.priceBadge}>
                          <Text style={styles.priceText}>{item.price}</Text>
                        </View>
                      </View>

                      <Text style={styles.cardTitle}>{item.title}</Text>
                      <Text numberOfLines={2} style={styles.cardDesc}>
                        {item.desc}
                      </Text>

                      <View style={styles.cardDivider} />

                      <View style={styles.cardFooter}>
                        <View style={styles.footerUserWrap}>
                          <Text style={styles.footerUser}>{item.user}</Text>
                          {item.verified && (
                            <Ionicons name="checkmark-circle" size={14} color="#3B82F6" style={{ marginLeft: 4 }} />
                          )}
                        </View>
                        <Text style={[styles.footerRating, { color: item.ratingColor }]}>★ {item.rating}</Text>
                        <Text style={styles.footerDistance}>
                          {item.distance}
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))
              ) : (
                <Text style={styles.emptyText}>
                  Chưa có bài đăng nào trong mục này
                </Text>
              )}
            </View>
          </ScrollView>
        </>
      ) : (
        <>
          <View style={styles.search}>
            <View style={styles.pSearch}>
              <Ionicons name="search-outline" size={24} color="#828282" />
              <TextInput
                style={styles.pSearchInput}
                placeholder="Tìm kiếm...."
                placeholderTextColor="#828282"
                value={postSearch}
                onChangeText={setPostSearch}
              />
            </View>
            <View style={{ marginLeft: 12 }}>
              <TouchableOpacity onPress={() => router.push("/account/notifications" as never)} style={{ position: "relative" }}>
                <Ionicons name="notifications-outline" size={35} color="black" />
                {unreadCount > 0 && (
                  <View style={{ position: "absolute", top: -2, right: -4, backgroundColor: "#ef4444", borderRadius: 10, minWidth: 18, height: 18, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 }}>
                    <Text style={{ color: "#fff", fontSize: 11, fontWeight: "700" }}>{unreadCount}</Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: 100 }}
          >
            {/* Banner quảng cáo */}
            <View
              style={{
                width: "99%",
                marginTop: 12,
                borderRadius: 20,
                overflow: "hidden",
              }}
            >
              <Image
                source={require("@/assets/images/18-pro-iphone.png")}
                style={styles.AdButton}
                resizeMode="cover"
              />
            </View>

            {/* Nút Đăng việc ngay */}
            <Text style={styles.pAsk}>Bạn cần giúp đỡ?</Text>
            <TouchableOpacity
              style={styles.pPostButton}
              activeOpacity={0.8}
              onPress={() => router.push(POST_ROUTES.postJob as never)}
            >
              <Ionicons name="add" size={28} color="#fff" />
              <Text style={styles.pPostButtonText}>Đăng việc ngay</Text>
            </TouchableOpacity>

            {/* Lịch sử đăng việc */}
            <TouchableOpacity
              style={styles.pSectionHead}
              activeOpacity={0.7}
              onPress={() => router.push("/posted-history" as never)}
            >
              <Text style={styles.pSectionTitle}>Lịch sử đăng việc</Text>
              <CircleArrowRight size={23} style={{ marginLeft: 12 }} />
            </TouchableOpacity>

            {visiblePosted.map((job) => {
              const st = POSTED_STATUS[job.status];
              return (
                <TouchableOpacity
                  key={job.id}
                  style={styles.pJob}
                  activeOpacity={0.85}
                  onPress={() =>
                    router.push({
                      pathname: POST_ROUTES.jobDetail,
                      params: { id: job.id },
                    } as never)
                  }
                >
                  <View style={styles.cardHeader}>
                    <View
                      style={[
                        styles.badgeWrapper,
                        !job.urgent && { backgroundColor: "#FFF0A3" },
                      ]}
                    >
                      <Text
                        style={[
                          styles.badgeText,
                          !job.urgent && { color: "#6B4F00" },
                        ]}
                      >
                        {job.time}
                      </Text>
                    </View>
                    <Text style={styles.cardTime}>{job.postedAgo}</Text>
                    <View style={styles.priceBadge}>
                      <Text style={styles.priceText}>{job.price}</Text>
                    </View>
                  </View>

                  <Text style={styles.cardTitle}>{job.title}</Text>

                  {job.workerName && (
                    <View style={styles.workerRow}>
                      <Text style={styles.workerLabel}>Người nhận: </Text>
                      <Text style={styles.workerName}>{job.workerName}</Text>
                      {job.workerVerified && (
                        <Ionicons
                          name="checkmark-circle"
                          size={14}
                          color="#3B82F6"
                          style={{ marginLeft: 4 }}
                        />
                      )}
                      <Text style={[styles.workerRating, { color: job.workerRatingColor || "#CD7F32" }]}>
                        ★ {job.workerRating}
                      </Text>
                    </View>
                  )}

                  <View style={styles.pJobBottom}>
                    <View style={[styles.pStatus, { backgroundColor: st.bg }]}>
                      {job.status === "accepted" && job.taskerAvatar && (
                        <Image
                          source={toSource(job.taskerAvatar)}
                          style={styles.pStatusAvatar}
                        />
                      )}
                      <Text style={{ fontSize: 13, color: st.color }}>
                        {st.label}
                      </Text>
                    </View>
                    {job.status === "done" && job.taskerAvatar && (
                      <Image
                        source={toSource(job.taskerAvatar)}
                        style={styles.pDoneAvatar}
                      />
                    )}
                    <View style={styles.pActions}>
                      {job.status !== "done" && (
                        <>
                          <TouchableOpacity
                            hitSlop={8}
                            onPress={() =>
                              router.push({
                                pathname: POST_ROUTES.postJob,
                                params: { id: job.id },
                              } as never)
                            }
                          >
                            <Ionicons name="create-outline" size={24} color="#000" />
                          </TouchableOpacity>
                          <TouchableOpacity
                            hitSlop={8}
                            onPress={() => handleDeletePosted(job.id)}
                          >
                            <Ionicons name="trash-outline" size={24} color="#B30000" />
                          </TouchableOpacity>
                        </>
                      )}
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
            {visiblePosted.length === 0 && (
              <Text style={styles.emptyText}>
                Chưa có việc nào. Bấm “Đăng việc ngay” để bắt đầu.
              </Text>
            )}

            {/* Taskers uy tín gần đây */}
            <View style={styles.pSectionHead}>
              <Text style={styles.pSectionTitle}>Taskers uy tín gần đây</Text>
              <CircleArrowRight size={23} style={{ marginLeft: 12 }} />
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {TRUSTED_TASKERS.map((t) => {
                const color = t.diamond ? "#14A7C4" : "#666";
                return (
                  <View
                    key={t.id}
                    style={[
                      styles.pTasker,
                      { backgroundColor: t.diamond ? "#E6F7F9" : "#E6E6E6" },
                    ]}
                  >
                    <View style={{ width: 56, height: 56 }}>
                      <Image source={toSource(t.avatar)} style={styles.pAvatar} />
                      {!!t.months && (
                        <View style={styles.pMonths}>
                          <Text style={{ fontSize: 11, color: "#2D6A3A" }}>
                            {t.months}
                          </Text>
                        </View>
                      )}
                      {t.online && <View style={styles.pOnline} />}
                    </View>
                    <View style={{ marginLeft: 12 }}>
                      <Text style={styles.footerUser}>{t.name}</Text>
                      <Text style={{ fontSize: 12, marginTop: 4, color }}>
                        ★ {t.rating} ({t.rank})
                      </Text>
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          </ScrollView>
        </>
      )}
      {/* Modal lọc khoảng giá thù lao */}
      <Modal
        visible={priceModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPriceModalOpen(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.45)",
            justifyContent: "center",
            padding: 20,
          }}
        >
          <View style={{ backgroundColor: "#fff", borderRadius: 16, padding: 18 }}>
            <Text style={{ fontSize: 17, fontWeight: "700", color: "#111", marginBottom: 12 }}>
              Lọc theo thù lao (VNĐ)
            </Text>

            <Text style={{ fontSize: 13, color: "#555", marginBottom: 8 }}>Chọn nhanh khoảng giá:</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
              {[
                { label: "Tất cả", min: null, max: null },
                { label: "Dưới 50.000đ", min: null, max: 50000 },
                { label: "50.000đ - 100.000đ", min: 50000, max: 100000 },
                { label: "Trên 100.000đ", min: 100000, max: null },
              ].map((preset) => (
                <TouchableOpacity
                  key={preset.label}
                  onPress={() => {
                    setMinPrice(preset.min !== null ? String(preset.min) : "");
                    setMaxPrice(preset.max !== null ? String(preset.max) : "");
                    setAppliedMin(preset.min);
                    setAppliedMax(preset.max);
                    setPriceModalOpen(false);
                  }}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: 20,
                    backgroundColor: "#f3f4f6",
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: "600", color: "#111" }}>{preset.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={{ fontSize: 13, color: "#555", marginBottom: 6 }}>Hoặc tự nhập khoảng giá:</Text>
            <View style={{ flexDirection: "row", gap: 10, marginBottom: 16 }}>
              <TextInput
                placeholder="Từ (vd: 20000)"
                keyboardType="number-pad"
                value={minPrice}
                onChangeText={setMinPrice}
                style={{
                  flex: 1,
                  borderWidth: 1,
                  borderColor: "#d1d5db",
                  borderRadius: 10,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                }}
              />
              <TextInput
                placeholder="Đến (vd: 100000)"
                keyboardType="number-pad"
                value={maxPrice}
                onChangeText={setMaxPrice}
                style={{
                  flex: 1,
                  borderWidth: 1,
                  borderColor: "#d1d5db",
                  borderRadius: 10,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                }}
              />
            </View>

            <View style={{ flexDirection: "row", gap: 10 }}>
              <TouchableOpacity
                onPress={() => {
                  setMinPrice("");
                  setMaxPrice("");
                  setAppliedMin(null);
                  setAppliedMax(null);
                  setPriceModalOpen(false);
                }}
                style={{
                  flex: 1,
                  paddingVertical: 11,
                  borderRadius: 10,
                  borderWidth: 1,
                  borderColor: "#d1d5db",
                  alignItems: "center",
                }}
              >
                <Text style={{ fontWeight: "600", color: "#374151" }}>Xóa lọc</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  setAppliedMin(minPrice.trim() ? Number(minPrice.trim()) : null);
                  setAppliedMax(maxPrice.trim() ? Number(maxPrice.trim()) : null);
                  setPriceModalOpen(false);
                }}
                style={{
                  flex: 1,
                  paddingVertical: 11,
                  borderRadius: 10,
                  backgroundColor: "#000000",
                  alignItems: "center",
                }}
              >
                <Text style={{ fontWeight: "700", color: "#ffffff" }}>Áp dụng</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal lọc theo khoảng cách */}
      <Modal
        visible={distanceModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setDistanceModalOpen(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.4)",
            justifyContent: "center",
            padding: 20,
          }}
        >
          <View
            style={{
              backgroundColor: "#ffffff",
              borderRadius: 16,
              padding: 18,
            }}
          >
            <Text style={{ fontSize: 17, fontWeight: "700", marginBottom: 12 }}>
              Chọn phạm vi khoảng cách
            </Text>

            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
              {[
                { label: "Dưới 500 m", km: 0.5 },
                { label: "Dưới 1 km", km: 1 },
                { label: "Dưới 3 km", km: 3 },
                { label: "Dưới 5 km", km: 5 },
                { label: "Dưới 10 km", km: 10 },
              ].map((preset) => {
                const active = maxDistanceKm === preset.km && customDistance === String(preset.km);
                return (
                  <TouchableOpacity
                    key={preset.label}
                    onPress={() => {
                      setCustomDistance(String(preset.km));
                      setMaxDistanceKm(preset.km);
                      setDistanceModalOpen(false);
                    }}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 7,
                      borderRadius: 20,
                      borderWidth: 1,
                      borderColor: active ? "#000" : "#e5e7eb",
                      backgroundColor: active ? "#000" : "#f9fafb",
                    }}
                  >
                    <Text style={{ fontSize: 13, fontWeight: "500", color: active ? "#fff" : "#111827" }}>
                      {preset.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={{ fontSize: 13, color: "#555", marginBottom: 6 }}>
              Hoặc nhập phạm vi tối đa (km):
            </Text>
            <TextInput
              placeholder="Ví dụ: 2.5"
              keyboardType="decimal-pad"
              value={customDistance}
              onChangeText={setCustomDistance}
              style={{
                borderWidth: 1,
                borderColor: "#d1d5db",
                borderRadius: 10,
                paddingHorizontal: 12,
                paddingVertical: 8,
                marginBottom: 16,
              }}
            />

            <View style={{ flexDirection: "row", gap: 10 }}>
              <TouchableOpacity
                onPress={() => {
                  setCustomDistance("");
                  setMaxDistanceKm(null);
                  setDistanceModalOpen(false);
                }}
                style={{
                  flex: 1,
                  paddingVertical: 11,
                  borderRadius: 10,
                  borderWidth: 1,
                  borderColor: "#d1d5db",
                  alignItems: "center",
                }}
              >
                <Text style={{ fontWeight: "600", color: "#374151" }}>Xóa lọc</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  const parsed = customDistance.trim()
                    ? Number(customDistance.trim().replace(",", "."))
                    : null;
                  setMaxDistanceKm(parsed !== null && Number.isFinite(parsed) && parsed > 0 ? parsed : null);
                  setDistanceModalOpen(false);
                }}
                style={{
                  flex: 1,
                  paddingVertical: 11,
                  borderRadius: 10,
                  backgroundColor: "#000000",
                  alignItems: "center",
                }}
              >
                <Text style={{ fontWeight: "700", color: "#ffffff" }}>Áp dụng</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 14,
    backgroundColor: "#fff",
  },
  categoryText: {
    fontSize: 12,
    marginTop: 6,
    fontWeight: "500",
    color: "black",
  },
  KhamPha: {
    flexDirection: "row",
    backgroundColor: "white",
    marginLeft: 14,
  },
  search: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 22,
  },
  activeCategoryText: {
    color: "#E04848",
    fontWeight: "700",
  },
  switchmodeButton: {
    alignItems: "center",
    borderRadius: 50,
    flexDirection: "row",
    position: "relative",
    marginTop: 15,
    backgroundColor: "#828282",
  },
  categoriesRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 3,
    backgroundColor: "#fff",
  },
  slider: {
    position: "absolute",
    width: 192,
    height: 45,
    backgroundColor: "#2C2C2C",
    borderRadius: 50,
  },
  tab: {
    width: 170,
    height: 45,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
    borderRadius: 50,
  },
  text: {
    fontSize: 16,
    fontFamily: "Hind Kochi",
    color: "white",
    textAlign: "center",
  },
  textD: {
    fontSize: 16,
    fontFamily: "Hind Kochi",
    color: "white",
    textAlign: "center",
  },
  findtaskButton: {
    backgroundColor: "#E6E6E6",
    flex: 1,
    height: 40,
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
  },
  iconContainer: {
    color: "#818080",
    marginLeft: "auto",
    marginRight: 16,
  },
  filter: {
    flexDirection: "row",
    marginTop: 19,
    gap: 6,
    width: "100%",
  },
  filterButton: {
    flex: 1,
    borderRadius: 6,
    borderWidth: 1,
    height: 35,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
    borderColor: "#E6E6E6",
  },
  FilterButtonKC: {
    flex: 1.2,
    borderRadius: 6,
    borderWidth: 1,
    height: 35,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingHorizontal: 6,
    borderColor: "#E6E6E6",
  },
  scrollContentContainer: {
    alignItems: "center",
    paddingBottom: 60,
  },
  AdButton: {
    aspectRatio: 2.43,
    width: "100%",
    height: 148,
  },
  activeText: {
    color: "#fff",
    fontWeight: "bold",
  },
  categoryItem: {
    alignItems: "center",
    justifyContent: "center",
  },
  cardListContainer: {
    paddingBottom: 40,
    paddingTop: 12,
  },
  card: {
    backgroundColor: "#F5F5F5",
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: "#111111",
    padding: 14,
    marginBottom: 14,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  badgeWrapper: {
    backgroundColor: "#FFD6D6",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    color: "#D32F2F",
    fontSize: 11,
    fontWeight: "700",
  },
  cardTime: {
    color: "#666",
    fontSize: 11,
    marginLeft: 8,
  },
  priceBadge: {
    marginLeft: "auto",
    backgroundColor: "#D6FFE0",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  priceText: {
    color: "#1B7A3D",
    fontSize: 12,
    fontWeight: "700",
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#000000",
    marginBottom: 6,
  },
  cardDesc: {
    fontSize: 13,
    color: "#333333",
    lineHeight: 18,
  },
  cardDivider: {
    height: 1,
    backgroundColor: "#222222",
    marginVertical: 10,
    marginHorizontal: -14,
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  footerUserWrap: {
    flexDirection: "row",
    alignItems: "center",
  },
  footerUser: {
    fontSize: 12,
    fontWeight: "500",
    color: "#111111",
  },
  footerRating: {
    fontSize: 12,
    fontWeight: "600",
    color: "#F59E0B",
  },
  footerDistance: {
    fontSize: 12,
    color: "#666666",
  },
  emptyText: {
    textAlign: "center",
    color: "#888",
    marginVertical: 20,
  },
  workerRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    marginBottom: 8,
  },
  workerLabel: {
    fontSize: 12,
    color: "#6B7280",
  },
  workerName: {
    fontSize: 12,
    fontWeight: "600",
    color: "#111827",
  },
  workerRating: {
    fontSize: 12,
    fontWeight: "600",
    marginLeft: 10,
  },
  // ----- Chế độ Đăng việc làm -----
  pSearch: {
    backgroundColor: "#E6E6E6",
    width: 320,
    height: 40,
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    gap: 10,
  },
  pSearchInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Inter",
    color: "#000",
    padding: 0,
  },
  pBellDot: {
    position: "absolute",
    top: 3,
    right: 5,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#D40000",
  },
  pAsk: {
    marginTop: 18,
    marginLeft: 6,
    marginBottom: 10,
    fontSize: 16,
    fontFamily: "Inter",
    fontWeight: "600",
    color: "#000",
  },
  pPostButton: {
    height: 52,
    borderRadius: 50,
    backgroundColor: "#2C2C2C",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  pPostButtonText: {
    color: "#fff",
    fontSize: 18,
    fontFamily: "Inter",
  },
  pSectionHead: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 20,
    marginBottom: 12,
    marginLeft: 6,
  },
  pSectionTitle: {
    fontSize: 17,
    fontFamily: "Inter",
    fontWeight: "600",
    color: "#000",
  },
  pJob: {
    backgroundColor: "#EFEFEF",
    borderWidth: 1.5,
    borderColor: "#000",
    borderRadius: 18,
    padding: 14,
    marginBottom: 12,
  },
  pJobBottom: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 4,
  },
  pStatus: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 5,
    borderRadius: 50,
  },
  pStatusAvatar: {
    position: "absolute",
    left: -8,
    top: -8,
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "#fff",
  },
  pDoneAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  pActions: {
    marginLeft: "auto",
    flexDirection: "row",
    alignItems: "center",
    gap: 20,
  },
  pTasker: {
    width: 240,
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    borderRadius: 18,
    marginRight: 12,
  },
  pAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#e1e1e1",
  },
  pMonths: {
    position: "absolute",
    bottom: -2,
    right: -4,
    paddingHorizontal: 7,
    borderRadius: 50,
    backgroundColor: "#BFF0C8",
  },
  pOnline: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: "#34c759",
    borderWidth: 2,
    borderColor: "#fff",
  },
});
