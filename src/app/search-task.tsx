import { API_BASE_URL } from "@/config/api";
import { getRatingInfo } from "@/utils/ratingRank";
import { formatTimeAgo } from "@/utils/timeAgo";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const CATEGORY_OPTIONS = ["Tất cả", "Khẩn cấp", "Thú cưng", "Dọn dẹp", "Chuyển đồ", "Khác"];
const SORT_OPTIONS = ["Mới nhất", "Gần nhất", "Thù lao cao", "Thù lao thấp"] as const;

const MARKER_POSITIONS = [
  { top: "16%", left: "44%" },
  { top: "24%", left: "14%" },
  { top: "20%", left: "76%" },
  { top: "48%", left: "42%" },
  { top: "58%", left: "12%" },
  { top: "62%", left: "70%" },
  { top: "76%", left: "28%" },
];

const parseDistanceKm = (raw?: string | number | null): number => {
  if (raw == null) return 9999;
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : 9999;
  const text = String(raw).trim().toLowerCase();
  const match = text.match(/([\d.,]+)/);
  if (!match) return 9999;
  const num = Number(match[1].replace(",", "."));
  if (!Number.isFinite(num)) return 9999;
  if (text.includes("km")) return num;
  if (text.includes("m")) return num / 1000;
  return num;
};

const formatShortPrice = (reward: number) => {
  if (!reward || reward <= 0) return "Thương lượng";
  if (reward >= 1000) return `${Math.round(reward / 1000)}k`;
  return `${reward}đ`;
};

export default function SearchTaskScreen() {
  const [jobs, setJobs] = useState<any[]>([]);
  const [keyword, setKeyword] = useState("");
  const [locationFilter, setLocationFilter] = useState("KTX khu A");
  const [editingSearch, setEditingSearch] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("Tất cả");
  const [sortBy, setSortBy] = useState<(typeof SORT_OPTIONS)[number]>("Mới nhất");
  const [showCatMenu, setShowCatMenu] = useState(false);
  const [showSortMenu, setShowSortMenu] = useState(false);
  const [selectedMarkerId, setSelectedMarkerId] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      fetch(`${API_BASE_URL}/api/jobs`)
        .then((res) => res.json())
        .then((rows) => {
          if (!Array.isArray(rows)) return;
          const mapped = rows.map((row: any) => {
            const ratingInfo = getRatingInfo(row.poster_rating);
            const rewardNum = Number(row.reward || 0);
            return {
              id: String(row.id),
              numericId: Number(row.id),
              jobType: row.job_type || "Khác",
              tag: `${(row.job_type || "CÔNG VIỆC").toUpperCase()} - ${row.time_option || "Linh hoạt"}`,
              rewardNumber: rewardNum,
              shortPrice: formatShortPrice(rewardNum),
              price: rewardNum > 0 ? `${rewardNum.toLocaleString("vi-VN")}vnđ` : "Thương lượng",
              title: row.title || "",
              desc: row.description || "Không có mô tả thêm.",
              location: row.location || "",
              user: row.poster_name || "Người dùng",
              verified: Boolean(row.poster_cccd && String(row.poster_cccd).trim() !== ""),
              rating: ratingInfo.label,
              ratingColor: ratingInfo.color,
              distance: row.distance || "Gần bạn",
              distanceKm: parseDistanceKm(row.distance_km ?? row.distance),
              timeAgo: formatTimeAgo(row.created_at),
            };
          });
          setJobs(mapped);
        })
        .catch(() => {});
    }, [])
  );

  const normalizeLoc = (s: string) =>
    s.trim().toLowerCase().replace(/k[íý]\s*túc\s*xá/g, "ktx");

  const baseFilteredJobs = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    const loc = normalizeLoc(locationFilter);
    const list = jobs.filter((item) => {
      const matchCategory = selectedCategory === "Tất cả" || item.jobType === selectedCategory;
      const matchLocation = !loc || normalizeLoc(item.location).includes(loc);
      const matchKeyword =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.desc.toLowerCase().includes(q) ||
        item.jobType.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q);
      return matchCategory && matchLocation && matchKeyword;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "Gần nhất") return a.distanceKm - b.distanceKm;
      if (sortBy === "Thù lao cao") return b.rewardNumber - a.rewardNumber;
      if (sortBy === "Thù lao thấp") return a.rewardNumber - b.rewardNumber;
      return b.numericId - a.numericId;
    });
  }, [jobs, keyword, locationFilter, selectedCategory, sortBy]);

  const filteredJobs = useMemo(() => {
    const list = [...baseFilteredJobs];
    if (selectedMarkerId) {
      const idx = list.findIndex((j) => j.id === selectedMarkerId);
      if (idx > 0) {
        const [picked] = list.splice(idx, 1);
        list.unshift(picked);
      }
    }
    return list;
  }, [baseFilteredJobs, selectedMarkerId]);

  const mapMarkers = baseFilteredJobs.slice(0, MARKER_POSITIONS.length);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      {/* Thanh tìm kiếm trên cùng */}
      <View style={styles.topSection}>
        <View style={styles.searchRow}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
            <Ionicons name="chevron-back" size={24} color="#111" />
          </TouchableOpacity>

          <View style={styles.searchCard}>
            <Ionicons name="search-outline" size={20} color="#111" style={{ marginRight: 10 }} />
            <View style={{ flex: 1 }}>
              <TextInput
                value={keyword}
                onChangeText={setKeyword}
                placeholder="Tìm task (vd: Khẩn cấp, Giao hàng...)"
                placeholderTextColor="#6B7280"
                autoFocus
                style={styles.searchInput}
              />
              {editingSearch ? (
                <TextInput
                  value={locationFilter}
                  onChangeText={setLocationFilter}
                  placeholder="Nhập khu vực..."
                  placeholderTextColor="#9CA3AF"
                  style={styles.locationInput}
                />
              ) : (
                <TouchableOpacity onPress={() => setEditingSearch(true)} style={styles.locationRow}>
                  <Ionicons name="location-sharp" size={12} color="#6B7280" />
                  <Text style={styles.locationText} numberOfLines={1}>
                    {locationFilter || "Tất cả khu vực"}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
            {keyword.length > 0 && (
              <TouchableOpacity onPress={() => setKeyword("")} style={{ marginRight: 8 }} hitSlop={6}>
                <Ionicons name="close-circle" size={18} color="#9CA3AF" />
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={() => setEditingSearch((v) => !v)} hitSlop={8}>
              <Ionicons name={editingSearch ? "checkmark" : "pencil-outline"} size={18} color="#111" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Hàng bộ lọc + số kết quả */}
        <View style={styles.filterBar}>
          <View style={styles.filterLeft}>
            <TouchableOpacity
              style={[styles.dropdownBtn, selectedCategory !== "Tất cả" && styles.dropdownBtnActive]}
              onPress={() => {
                setShowCatMenu((v) => !v);
                setShowSortMenu(false);
              }}
            >
              <Text style={[styles.dropdownText, selectedCategory !== "Tất cả" && { color: "#fff" }]}>
                {selectedCategory === "Tất cả" ? "Chung" : selectedCategory}
              </Text>
              <Ionicons
                name="chevron-down"
                size={14}
                color={selectedCategory !== "Tất cả" ? "#fff" : "#374151"}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.dropdownBtn}
              onPress={() => {
                setShowSortMenu((v) => !v);
                setShowCatMenu(false);
              }}
            >
              <Text style={styles.dropdownText}>{sortBy}</Text>
              <Ionicons name="chevron-down" size={14} color="#374151" />
            </TouchableOpacity>
          </View>

          <Text style={styles.resultCount}>{filteredJobs.length} kết quả</Text>
        </View>

        {showCatMenu && (
          <View style={styles.menuRow}>
            {CATEGORY_OPTIONS.map((cat) => (
              <TouchableOpacity
                key={cat}
                style={[styles.menuChip, selectedCategory === cat && styles.menuChipActive]}
                onPress={() => {
                  setSelectedCategory(cat);
                  setShowCatMenu(false);
                }}
              >
                <Text style={[styles.menuChipText, selectedCategory === cat && { color: "#fff" }]}>
                  {cat}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {showSortMenu && (
          <View style={styles.menuRow}>
            {SORT_OPTIONS.map((opt) => (
              <TouchableOpacity
                key={opt}
                style={[styles.menuChip, sortBy === opt && styles.menuChipActive]}
                onPress={() => {
                  setSortBy(opt);
                  setShowSortMenu(false);
                }}
              >
                <Text style={[styles.menuChipText, sortBy === opt && { color: "#fff" }]}>
                  {opt}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>

      {/* Khung bản đồ mini trực quan */}
      <View style={styles.mapContainer}>
        {/* Lưới đường mô phỏng bản đồ */}
        <View style={[styles.roadH, { top: "28%" }]} />
        <View style={[styles.roadH, { top: "64%" }]} />
        <View style={[styles.roadV, { left: "30%" }]} />
        <View style={[styles.roadV, { left: "66%" }]} />
        <View style={styles.parkPatch} />

        {/* Nhãn vị trí trung tâm */}
        <View style={styles.centerPin}>
          <Ionicons name="locate" size={14} color="#2563EB" />
          <Text style={styles.centerPinText}>{locationFilter || "Khu vực của bạn"}</Text>
        </View>

        {/* Các ghim giá tiền công việc */}
        {mapMarkers.map((job, idx) => {
          const pos = MARKER_POSITIONS[idx];
          const isSelected = selectedMarkerId === job.id || (!selectedMarkerId && idx === 0);
          return (
            <TouchableOpacity
              key={job.id}
              activeOpacity={0.85}
              onPress={() => setSelectedMarkerId(job.id)}
              style={[
                styles.priceMarker,
                { top: pos.top as any, left: pos.left as any },
                isSelected && styles.priceMarkerActive,
              ]}
            >
              <Text style={[styles.priceMarkerText, isSelected && { color: "#fff" }]}>
                {job.shortPrice}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Danh sách kết quả dạng Bottom Sheet */}
      <View style={styles.sheetContainer}>
        <View style={styles.sheetHandle} />
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
        >
          {filteredJobs.length === 0 ? (
            <Text style={styles.emptyText}>Không tìm thấy công việc phù hợp.</Text>
          ) : (
            filteredJobs.map((item) => {
              const highlighted = selectedMarkerId === item.id;
              return (
                <TouchableOpacity
                  key={item.id}
                  activeOpacity={0.8}
                  onPress={() =>
                    router.push({ pathname: "/ChitietCV", params: { id: item.id } } as never)
                  }
                  style={[styles.card, highlighted && styles.cardHighlighted]}
                >
                  <View style={styles.cardHeader}>
                    <View style={styles.badgeWrapper}>
                      <Text numberOfLines={1} style={styles.badgeText}>{item.tag}</Text>
                    </View>
                    <Text style={styles.cardTime}>{item.timeAgo}</Text>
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
                        <Ionicons
                          name="checkmark-circle"
                          size={14}
                          color="#3B82F6"
                          style={{ marginLeft: 4 }}
                        />
                      )}
                    </View>
                    <Text style={[styles.footerRating, { color: item.ratingColor }]}>
                      ★ {item.rating}
                    </Text>
                    <View style={styles.distanceWrap}>
                      <Ionicons name="location-outline" size={13} color="#666" style={{ marginRight: 2 }} />
                      <Text style={styles.footerDistance}>{item.distance}</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#fff" },
  topSection: { paddingHorizontal: 14, paddingTop: 6, paddingBottom: 10, backgroundColor: "#fff" },
  searchRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F3F4F6",
  },
  searchCard: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F3F4F6",
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  searchInput: {
    fontSize: 15,
    fontWeight: "600",
    color: "#111827",
    paddingVertical: 0,
  },
  locationRow: { flexDirection: "row", alignItems: "center", marginTop: 2, gap: 3 },
  locationText: { fontSize: 12, color: "#6B7280" },
  locationInput: {
    fontSize: 12,
    color: "#374151",
    borderBottomWidth: 1,
    borderBottomColor: "#D1D5DB",
    paddingVertical: 1,
    marginTop: 2,
  },
  filterBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 10,
  },
  filterLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  dropdownBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    backgroundColor: "#fff",
  },
  dropdownBtnActive: { backgroundColor: "#111827", borderColor: "#111827" },
  dropdownText: { fontSize: 13, fontWeight: "500", color: "#111827" },
  resultCount: { fontSize: 13, color: "#4B5563", fontWeight: "500" },
  menuRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 },
  menuChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    backgroundColor: "#F3F4F6",
  },
  menuChipActive: { backgroundColor: "#111827" },
  menuChipText: { fontSize: 12, fontWeight: "500", color: "#374151" },

  mapContainer: {
    height: 190,
    backgroundColor: "#EBF0F5",
    position: "relative",
    overflow: "hidden",
  },
  roadH: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 10,
    backgroundColor: "#FFFFFF",
    opacity: 0.85,
  },
  roadV: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 10,
    backgroundColor: "#FFFFFF",
    opacity: 0.85,
  },
  parkPatch: {
    position: "absolute",
    right: 14,
    bottom: 16,
    width: 56,
    height: 38,
    borderRadius: 8,
    backgroundColor: "#D1FAE5",
  },
  centerPin: {
    position: "absolute",
    top: "44%",
    left: "38%",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(255,255,255,0.9)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  centerPinText: { fontSize: 11, fontWeight: "700", color: "#2563EB" },
  priceMarker: {
    position: "absolute",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 18,
    shadowColor: "#000",
    shadowOpacity: 0.14,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  priceMarkerActive: { backgroundColor: "#111827" },
  priceMarkerText: { fontSize: 12, fontWeight: "700", color: "#111827" },

  sheetContainer: {
    flex: 1,
    backgroundColor: "#fff",
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    marginTop: -10,
    paddingTop: 8,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: -2 },
    elevation: 4,
  },
  sheetHandle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#D1D5DB",
    alignSelf: "center",
    marginBottom: 8,
  },
  listContent: { paddingHorizontal: 14, paddingBottom: 30 },
  emptyText: { textAlign: "center", color: "#6B7280", marginTop: 32, fontSize: 14 },

  card: {
    backgroundColor: "#F5F5F5",
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: "#111111",
    padding: 14,
    marginBottom: 14,
  },
  cardHighlighted: {
    borderColor: "#2563EB",
    borderWidth: 2,
  },
  cardHeader: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  badgeWrapper: {
    backgroundColor: "#FFD6D6",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    flexShrink: 1,
  },
  badgeText: { color: "#D32F2F", fontSize: 11, fontWeight: "700" },
  cardTime: { color: "#666", fontSize: 11, marginLeft: 8 },
  priceBadge: {
    marginLeft: "auto",
    backgroundColor: "#D6FFE0",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  priceText: { color: "#1B7A3D", fontSize: 12, fontWeight: "700" },
  cardTitle: { fontSize: 17, fontWeight: "700", color: "#000000", marginBottom: 6 },
  cardDesc: { fontSize: 13, color: "#333333", lineHeight: 18 },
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
  footerUserWrap: { flexDirection: "row", alignItems: "center" },
  footerUser: { fontSize: 12, fontWeight: "500", color: "#111111" },
  footerRating: { fontSize: 12, fontWeight: "600" },
  distanceWrap: { flexDirection: "row", alignItems: "center" },
  footerDistance: { fontSize: 12, color: "#666666" },
});
