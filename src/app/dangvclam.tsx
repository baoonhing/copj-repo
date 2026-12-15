import { API_BASE_URL, getCurrentUser } from "@/config/api";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const JOB_TYPES = ["Khẩn cấp", "Thú cưng", "Dọn dẹp", "Chuyển đồ", "Khác"];
const TIME_OPTIONS = ["Ngay bây giờ", "Hôm nay"];
const HOUR_PRESETS = ["08:00", "10:00", "12:00", "14:00", "16:00", "18:00", "20:00"];
const MAX_IMAGES = 5;
const SERVICE_FEE_RATE = 0.1;

// 30000 -> "30.000"
const formatMoney = (n: number) =>
  String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

export default function PostJobScreen({}) {
  const { id: editId } = useLocalSearchParams<{ id?: string }>();
  const isEdit = Boolean(editId && /^\d+$/.test(editId));
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState(
    "",
  );
  const [reward, setReward] = useState("");
  const [jobType, setJobType] = useState("");
  const [time, setTime] = useState("");
  const [desc, setDesc] = useState("");
  const [experience, setExperience] = useState<"Không yêu cầu kinh nghiệm" | "Yêu cầu kinh nghiệm">("Không yêu cầu kinh nghiệm");
  const [images, setImages] = useState<string[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isEdit) return;
    fetch(`${API_BASE_URL}/api/jobs/${editId}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((row) => {
        if (!row) return;
        setTitle(row.title || "");
        setLocation(row.location || "");
        setReward(String(row.reward || ""));
        setJobType(row.job_type || "");
        setTime(row.time_option || "");
        setDesc(row.description || "");
        if (row.experience === "Yêu cầu kinh nghiệm" || row.experience === "Không yêu cầu kinh nghiệm") {
          setExperience(row.experience);
        }
        if (row.images) {
          try {
            const parsed = JSON.parse(row.images);
            if (Array.isArray(parsed)) setImages(parsed);
          } catch {}
        }
      })
      .catch(() => {});
  }, [editId, isEdit]);
  const [picker, setPicker] = useState<"type" | "time" | null>(null);
  const [selectedDateOffset, setSelectedDateOffset] = useState(0);
  const [customHour, setCustomHour] = useState(() => {
    const d = new Date();
    const nextH = (d.getHours() + 1) % 24;
    return `${String(nextH).padStart(2, "0")}:00`;
  });
  const [timePickerError, setTimePickerError] = useState("");

  const upcomingDates = Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const yyyy = d.getFullYear();
    return {
      offset: i,
      label: i === 0 ? `Hôm nay (${dd}/${mm})` : i === 1 ? `Ngày mai (${dd}/${mm})` : `${dd}/${mm}`,
      fullDate: `${dd}/${mm}/${yyyy}`,
    };
  });

  const rewardNumber = Number(reward) || 0;
  const fee = Math.round(rewardNumber * SERVICE_FEE_RATE);
  const total = rewardNumber + fee;

  const handleAddImage = async () => {
    if (images.length >= MAX_IMAGES) {
      Alert.alert("Tối đa " + MAX_IMAGES + " hình ảnh");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      selectionLimit: MAX_IMAGES - images.length,
      quality: 0.4,
      base64: true,
    });
    if (!result.canceled) {
      const uris = result.assets.map((a) =>
        a.base64 ? `data:image/jpeg;base64,${a.base64}` : a.uri
      );
      setImages((prev) => [...prev, ...uris].slice(0, MAX_IMAGES));
    }
  };

  const handleRemoveImage = (uri: string) => {
    setImages((prev) => prev.filter((u) => u !== uri));
  };

  const handlePost = async () => {
    if (title.trim() === "") {
      setError("Vui lòng nhập tiêu đề công việc");
      return;
    }
    if (rewardNumber <= 0) {
      setError("Thù lao phải lớn hơn 0");
      return;
    }
    if (location.trim() === "") {
      setError("Vui lòng nhập địa điểm");
      return;
    }
    if (jobType.trim() === "") {
      setError("Vui lòng chọn loại công việc");
      return;
    }
    if (time.trim() === "") {
      setError("Vui lòng chọn thời gian");
      return;
    }
    const user = getCurrentUser();
    if (!user?.id) {
      setError("Vui lòng đăng nhập để đăng việc!");
      return;
    }

    setError("");
    try {
      const url = isEdit ? `${API_BASE_URL}/api/jobs/${editId}` : `${API_BASE_URL}/api/jobs`;
      const method = isEdit ? "PUT" : "POST";
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: user.id,
          title: title.trim(),
          location: location.trim(),
          reward: rewardNumber,
          job_type: jobType || "Khác",
          time_option: time || "Ngay bây giờ",
          description: desc.trim(),
          experience,
          images,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || (isEdit ? "Lưu thay đổi thất bại!" : "Đăng việc thất bại!"));
        return;
      }
      Alert.alert(isEdit ? "Lưu thay đổi thành công" : "Đăng việc thành công", "", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (err) {
      setError("Không kết nối được tới server!");
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          hitSlop={8}
          onPress={() => router.back()}
        >
          <Ionicons name="chevron-back" size={28} color="#000000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{isEdit ? "Chỉnh sửa công việc" : "Đăng việc"}</Text>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scroll}
        >
          {/* Tiêu đề công việc */}
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Tiêu đề{"\n"}công việc</Text>
            <TextInput
              style={styles.rowInput}
              placeholder="..."
              placeholderTextColor="#9ca3af"
              value={title}
              onChangeText={setTitle}
            />
          </View>

          {/* Địa điểm thực hiện */}
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Địa điểm{"\n"}thực hiện</Text>
            <TextInput
              style={styles.rowInput}
              value={location}
              onChangeText={setLocation}
              multiline
            />
            <Ionicons name="location-sharp" size={34} color="#828282" />
          </View>

          {/* Thù lao công việc */}
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Thù lao{"\n"}công việc</Text>
            <TextInput
              style={[styles.rowInput, styles.green]}
              value={reward === "" ? "" : formatMoney(Number(reward))}
              onChangeText={(t) => setReward(t.replace(/\D/g, ""))}
              keyboardType="number-pad"
              placeholder="0"
              placeholderTextColor="#9ca3af"
            />
            <Text style={[styles.rowInput, styles.green, styles.unit]}>vnđ</Text>
          </View>

          {/* Loại công việc / Thời gian */}
          <View style={styles.selectRow}>
            <TouchableOpacity
              style={styles.select}
              activeOpacity={0.8}
              onPress={() => setPicker("type")}
            >
              <Text style={[styles.selectText, jobType !== "" && styles.blackText]}>
                {jobType || "Loại công việc"}
              </Text>
              <Ionicons name="chevron-down" size={16} color="#9ca3af" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.select}
              activeOpacity={0.8}
              onPress={() => setPicker("time")}
            >
              <Text style={[styles.selectText, time !== "" && styles.blackText]}>
                {time || "Thời gian"}
              </Text>
              <Ionicons name="chevron-down" size={16} color="#9ca3af" />
            </TouchableOpacity>
          </View>

          {/* Mô tả chi tiết */}
          <Text style={styles.sectionLabel}>MÔ TẢ CHI TIẾT</Text>
          <TextInput
            style={styles.descInput}
            placeholder="..."
            placeholderTextColor="#9ca3af"
            value={desc}
            onChangeText={setDesc}
            multiline
            textAlignVertical="top"
          />

          {/* Chọn yêu cầu kinh nghiệm */}
          <Text style={{ fontSize: 14, fontWeight: "600", color: "#111", marginTop: 14, marginBottom: 8 }}>
            Yêu cầu kinh nghiệm
          </Text>
          <View style={{ flexDirection: "row", gap: 10, marginBottom: 14 }}>
            {(["Không yêu cầu kinh nghiệm", "Yêu cầu kinh nghiệm"] as const).map((opt) => {
              const active = experience === opt;
              return (
                <TouchableOpacity
                  key={opt}
                  onPress={() => setExperience(opt)}
                  activeOpacity={0.8}
                  style={{
                    flex: 1,
                    paddingVertical: 10,
                    paddingHorizontal: 10,
                    borderRadius: 10,
                    borderWidth: 1,
                    borderColor: active ? "#000000" : "#d1d5db",
                    backgroundColor: active ? "#000000" : "#ffffff",
                    alignItems: "center",
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: "600", color: active ? "#ffffff" : "#374151" }}>
                    {opt}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Thêm hình ảnh */}
          <TouchableOpacity
            style={styles.addImage}
            activeOpacity={0.8}
            onPress={handleAddImage}
          >
            <Text style={styles.addImageText}>Thêm hình ảnh</Text>
            <Ionicons name="add" size={20} color="#000000" />
          </TouchableOpacity>

          {images.length > 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginTop: 14 }}
            >
              {images.map((uri) => (
                <View key={uri} style={styles.thumbWrap}>
                  <Image source={{ uri }} style={styles.thumb} />
                  <TouchableOpacity
                    style={styles.thumbRemove}
                    hitSlop={6}
                    onPress={() => handleRemoveImage(uri)}
                  >
                    <Ionicons name="close" size={14} color="#ffffff" />
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
          )}

          {error !== "" && <Text style={styles.errorText}>{error}</Text>}
        </ScrollView>

        {/* Tổng kết chi phí + nút Đăng */}
        <View style={styles.summary}>
          <View style={styles.summaryRow}>
            <Text style={[styles.summaryText, styles.green]}>Thù lao chi trả</Text>
            <Text style={[styles.summaryText, styles.green]}>
              {formatMoney(rewardNumber)} vnđ
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryText}>Phí dịch vụ (10%)</Text>
            <Text style={styles.summaryText}>{formatMoney(fee)} vnđ</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={[styles.summaryTotal, styles.red]}>Tổng</Text>
            <Text style={[styles.summaryTotal, styles.red]}>
              {formatMoney(total)} vnđ
            </Text>
          </View>
        </View>
        <SafeAreaView edges={["bottom"]} style={styles.postWrap}>
          <TouchableOpacity
            style={styles.button}
            activeOpacity={0.8}
            onPress={handlePost}
          >
            <Text style={styles.buttonText}>{isEdit ? "Lưu thay đổi" : "Đăng"}</Text>
          </TouchableOpacity>
        </SafeAreaView>
      </KeyboardAvoidingView>

      {/* Menu chọn Loại công việc / Thời gian */}
      <Modal
        visible={picker !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setPicker(null)}
      >
        <Pressable style={styles.backdrop} onPress={() => setPicker(null)}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <Text style={styles.sheetTitle}>
              {picker === "type" ? "Loại công việc" : "Thời gian thực hiện"}
            </Text>

            {picker === "type" ? (
              JOB_TYPES.map((opt) => (
                <TouchableOpacity
                  key={opt}
                  style={styles.sheetItem}
                  activeOpacity={0.7}
                  onPress={() => {
                    setJobType(opt);
                    setPicker(null);
                  }}
                >
                  <Text style={styles.sheetItemText}>{opt}</Text>
                </TouchableOpacity>
              ))
            ) : (
              <View>
                {/* 2 lựa chọn nhanh: Ngay bây giờ & Hôm nay */}
                {TIME_OPTIONS.map((opt) => (
                  <TouchableOpacity
                    key={opt}
                    style={styles.sheetItem}
                    activeOpacity={0.7}
                    onPress={() => {
                      setTime(opt);
                      setTimePickerError("");
                      setPicker(null);
                    }}
                  >
                    <Text style={styles.sheetItemText}>{opt}</Text>
                  </TouchableOpacity>
                ))}

                {/* Chọn ngày & giờ cụ thể (chỉ từ hôm nay trở về sau) */}
                <Text style={{ fontSize: 13, fontWeight: "600", color: "#374151", marginTop: 14, marginBottom: 8 }}>
                  Hoặc chọn ngày & giờ cụ thể:
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                  <View style={{ flexDirection: "row", gap: 8 }}>
                    {upcomingDates.map((d) => {
                      const active = selectedDateOffset === d.offset;
                      return (
                        <TouchableOpacity
                          key={d.offset}
                          onPress={() => {
                            setSelectedDateOffset(d.offset);
                            setTimePickerError("");
                          }}
                          style={{
                            paddingHorizontal: 12,
                            paddingVertical: 8,
                            borderRadius: 16,
                            borderWidth: 1,
                            borderColor: active ? "#000" : "#d1d5db",
                            backgroundColor: active ? "#000" : "#fff",
                          }}
                        >
                          <Text style={{ fontSize: 12, fontWeight: "600", color: active ? "#fff" : "#374151" }}>
                            {d.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </ScrollView>

                <Text style={{ fontSize: 12, color: "#6b7280", marginBottom: 6 }}>
                  Chọn giờ hoặc nhập (HH:MM):
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
                  <View style={{ flexDirection: "row", gap: 6 }}>
                    {HOUR_PRESETS.map((h) => {
                      const active = customHour === h;
                      return (
                        <TouchableOpacity
                          key={h}
                          onPress={() => {
                            setCustomHour(h);
                            setTimePickerError("");
                          }}
                          style={{
                            paddingHorizontal: 10,
                            paddingVertical: 6,
                            borderRadius: 12,
                            backgroundColor: active ? "#000" : "#f3f4f6",
                          }}
                        >
                          <Text style={{ fontSize: 12, fontWeight: "600", color: active ? "#fff" : "#111" }}>
                            {h}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </ScrollView>

                <TextInput
                  value={customHour}
                  onChangeText={(v) => {
                    setCustomHour(v);
                    setTimePickerError("");
                  }}
                  placeholder="HH:MM (ví dụ 14:30)"
                  style={{
                    borderWidth: 1,
                    borderColor: "#d1d5db",
                    borderRadius: 10,
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    fontSize: 14,
                    marginBottom: 8,
                  }}
                />

                {timePickerError !== "" && (
                  <Text style={{ color: "#dc2626", fontSize: 12, marginBottom: 8 }}>{timePickerError}</Text>
                )}

                <TouchableOpacity
                  onPress={() => {
                    const match = /^(\d{1,2}):(\d{2})$/.exec(customHour.trim());
                    if (!match) {
                      setTimePickerError("Giờ không hợp lệ! Vui lòng nhập dạng HH:MM (ví dụ 14:30).");
                      return;
                    }
                    const hh = Number(match[1]);
                    const mm = Number(match[2]);
                    if (hh < 0 || hh > 23 || mm < 0 || mm > 59) {
                      setTimePickerError("Giờ phải từ 00:00 đến 23:59.");
                      return;
                    }
                    const now = new Date();
                    if (selectedDateOffset === 0) {
                      const chosenMinutes = hh * 60 + mm;
                      const nowMinutes = now.getHours() * 60 + now.getMinutes();
                      if (chosenMinutes < nowMinutes) {
                        setTimePickerError("Không thể chọn giờ trong quá khứ! Hãy chọn từ hiện tại trở đi.");
                        return;
                      }
                    }
                    const chosenDate = upcomingDates[selectedDateOffset];
                    const formattedHour = `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
                    setTime(`${formattedHour} - ${chosenDate.fullDate}`);
                    setTimePickerError("");
                    setPicker(null);
                  }}
                  style={{
                    backgroundColor: "#000",
                    borderRadius: 10,
                    paddingVertical: 11,
                    alignItems: "center",
                    marginTop: 4,
                  }}
                >
                  <Text style={{ color: "#fff", fontWeight: "700", fontSize: 14 }}>
                    Xác nhận ngày & giờ
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  header: {
    height: 56,
    alignItems: "center",
    justifyContent: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  backButton: {
    position: "absolute",
    left: 16,
    height: 56,
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: "Semi Bold",
    color: "#000000",
  },
  scroll: {
    paddingBottom: 24,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 76,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  rowLabel: {
    width: 104,
    fontSize: 14,
    lineHeight: 24,
    fontFamily: "Inter",
    color: "#000000",
  },
  rowInput: {
    flex: 1,
    fontSize: 17,
    fontFamily: "Inter",
    color: "#000000",
    padding: 0,
  },
  unit: {
    flex: 0,
    marginLeft: 4,
  },
  green: {
    color: "#2B8A00",
  },
  red: {
    color: "#ff0000",
  },
  blackText: {
    color: "#000000",
  },
  selectRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    marginTop: 14,
  },
  select: {
    width: "48%",
    height: 44,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 8,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  selectText: {
    fontSize: 16,
    fontFamily: "Inter",
    color: "#000000",
  },
  sectionLabel: {
    marginTop: 18,
    marginBottom: 10,
    marginLeft: 18,
    fontSize: 14,
    fontFamily: "Inter",
    color: "#000000",
  },
  descInput: {
    height: 120,
    marginHorizontal: 18,
    borderWidth: 1.5,
    borderColor: "#9E9E9E",
    borderRadius: 20,
    backgroundColor: "#fafafa",
    paddingHorizontal: 16,
    paddingTop: 12,
    fontSize: 15,
    fontFamily: "Inter",
    color: "#000000",
  },
  addImage: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 22,
    marginLeft: 18,
    height: 44,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 8,
  },
  addImageText: {
    fontSize: 16,
    fontFamily: "Inter",
    color: "#000000",
  },
  thumbWrap: {
    marginLeft: 18,
  },
  thumb: {
    width: 100,
    height: 154,
    backgroundColor: "#e1e1e1",
  },
  thumbRemove: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "rgba(0,0,0,0.6)",
    alignItems: "center",
    justifyContent: "center",
  },
  errorText: {
    marginTop: 14,
    marginHorizontal: 18,
    color: "red",
    fontSize: 12,
  },
  summary: {
    backgroundColor: "#C2F0FF",
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
    paddingHorizontal: 28,
    paddingTop: 28,
    paddingBottom: 20,
    gap: 12,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  summaryText: {
    fontSize: 17,
    fontFamily: "Inter",
    color: "#000000",
  },
  summaryTotal: {
    fontSize: 22,
    fontFamily: "Inter",
  },
  postWrap: {
    backgroundColor: "#ffffff",
    paddingHorizontal: 28,
    paddingTop: 10,
  },
  button: {
    width: "100%",
    height: 56,
    backgroundColor: "#000000",
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  buttonText: {
    color: "#ffffff",
    fontSize: 20,
    fontFamily: "Inter",
  },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: "#ffffff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 32,
  },
  sheetTitle: {
    fontSize: 16,
    fontFamily: "Semi Bold",
    color: "#000000",
    marginBottom: 8,
  },
  sheetItem: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#f3f4f6",
  },
  sheetItemText: {
    fontSize: 16,
    fontFamily: "Inter",
    color: "#000000",
  },
});
