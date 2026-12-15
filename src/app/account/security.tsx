import { AccountCard, AccountPage, SectionLabel } from "@/components/account/AccountPage";
import { API_BASE_URL, getCurrentUser, setCurrentUser } from "@/config/api";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, Modal, Pressable, StyleSheet, Switch, Text, TextInput, View } from "react-native";

export default function SecurityScreen() {
  const [user, setUser] = useState(getCurrentUser());
  const [biometric, setBiometric] = useState(false);
  const [loginAlert, setLoginAlert] = useState(true);
  const [cccdModalOpen, setCccdModalOpen] = useState(false);
  const [cccdInput, setCccdInput] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useFocusEffect(
    useCallback(() => {
      setUser(getCurrentUser());
    }, [])
  );

  const hasPhone = Boolean(user?.phone && String(user.phone).trim() !== "");
  const hasEmail = Boolean(user?.email && String(user.email).trim() !== "");
  const hasCccd = Boolean(user?.cccd && String(user.cccd).trim() !== "");

  const handleVerifyCccd = async () => {
    const trimmed = cccdInput.trim();
    if (!/^\d{12}$/.test(trimmed)) {
      Alert.alert("Số CCCD không hợp lệ", "Vui lòng nhập đúng 12 chữ số trên Căn cước công dân.");
      return;
    }
    if (!user?.id) {
      Alert.alert("Lỗi", "Vui lòng đăng nhập lại để xác thực.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/user/${user.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: user.full_name,
          email: user.email,
          phone: user.phone || "",
          address: (user as any).address || "",
          cccd: trimmed,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        Alert.alert("Thất bại", data.message || "Không thể xác thực CCCD.");
        return;
      }
      const updated = { ...user, ...(data.user || {}), cccd: trimmed };
      setCurrentUser(updated);
      setUser(updated);
      setCccdModalOpen(false);
      setCccdInput("");
      Alert.alert("Xác thực thành công", "Tài khoản của bạn đã nhận được tích xanh!");
    } catch {
      Alert.alert("Lỗi", "Không kết nối được tới server.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AccountPage title="Bảo mật" subtitle="Quản lý cách bảo vệ và xác minh tài khoản của bạn.">
      <SectionLabel>XÁC MINH TÀI KHOẢN</SectionLabel>
      <AccountCard>
        <View style={[styles.row, styles.border]}>
          <View style={styles.copy}>
            <Text style={styles.title}>Số điện thoại</Text>
            <Text style={styles.detail}>
              {hasPhone ? `${user?.phone} · Đã xác minh` : "Chưa cập nhật số điện thoại"}
            </Text>
          </View>
          <Text style={[styles.verified, !hasPhone && { color: "#888" }]}>
            {hasPhone ? "Đã xác minh" : "Chưa xác minh"}
          </Text>
        </View>
        <View style={[styles.row, styles.border]}>
          <View style={styles.copy}>
            <Text style={styles.title}>Email</Text>
            <Text style={styles.detail}>{hasEmail ? user?.email : "Chưa cập nhật email"}</Text>
          </View>
          <Text style={[styles.verified, !hasEmail && { color: "#888" }]}>
            {hasEmail ? "Đã xác minh" : "Chưa xác minh"}
          </Text>
        </View>
        <Pressable
          style={styles.row}
          disabled={hasCccd}
          onPress={() => {
            setCccdInput("");
            setCccdModalOpen(true);
          }}
        >
          <View style={styles.copy}>
            <Text style={styles.title}>Căn cước công dân (CCCD)</Text>
            <Text style={styles.detail}>
              {hasCccd
                ? `••••••••${String(user?.cccd).slice(-4)} · Đã nhận tích xanh`
                : "Chưa xác thực · Xác thực để nhận tích xanh"}
            </Text>
          </View>
          <Text style={[styles.verified, !hasCccd && { color: "#2563EB" }]}>
            {hasCccd ? "Đã xác minh" : "Xác thực ngay ›"}
          </Text>
        </Pressable>
      </AccountCard>
      <SectionLabel>ĐĂNG NHẬP AN TOÀN</SectionLabel>
      <AccountCard>
        <View style={[styles.row, styles.border]}><View style={styles.copy}><Text style={styles.title}>Đăng nhập bằng sinh trắc học</Text><Text style={styles.detail}>Dùng Face ID hoặc vân tay trên thiết bị</Text></View><Switch value={biometric} onValueChange={setBiometric} trackColor={{ false: "#ddd", true: "#f2a0a2" }} thumbColor={biometric ? "#e96d70" : "#fff"} /></View>
        <View style={styles.row}><View style={styles.copy}><Text style={styles.title}>Cảnh báo đăng nhập mới</Text><Text style={styles.detail}>Báo cho bạn khi tài khoản đăng nhập trên thiết bị lạ</Text></View><Switch value={loginAlert} onValueChange={setLoginAlert} trackColor={{ false: "#ddd", true: "#f2a0a2" }} thumbColor={loginAlert ? "#e96d70" : "#fff"} /></View>
      </AccountCard>
      <Pressable
        style={styles.password}
        onPress={() =>
          Alert.alert(
            "Đổi mật khẩu",
            `Liên kết xác minh sẽ được gửi đến email ${user?.email || "của bạn"}.`
          )
        }
      >
        <Text style={styles.passwordText}>Đổi mật khẩu</Text>
        <Text style={styles.arrow}>›</Text>
      </Pressable>
      <Text style={styles.note}>Co-work không bao giờ yêu cầu bạn cung cấp mã OTP hoặc mật khẩu qua tin nhắn.</Text>

      <Modal visible={cccdModalOpen} transparent animationType="fade" onRequestClose={() => setCccdModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Xác thực CCCD</Text>
            <Text style={styles.modalDesc}>
              Nhập 12 chữ số trên Căn cước công dân để xác minh danh tính và nhận tích xanh cho tài khoản.
            </Text>
            <TextInput
              value={cccdInput}
              onChangeText={setCccdInput}
              placeholder="Nhập 12 số CCCD"
              keyboardType="number-pad"
              maxLength={12}
              style={styles.modalInput}
            />
            <View style={styles.modalActions}>
              <Pressable style={[styles.modalBtn, styles.modalBtnCancel]} onPress={() => setCccdModalOpen(false)}>
                <Text style={{ color: "#374151", fontWeight: "600" }}>Hủy</Text>
              </Pressable>
              <Pressable
                style={[styles.modalBtn, styles.modalBtnConfirm, submitting && { opacity: 0.6 }]}
                disabled={submitting}
                onPress={handleVerifyCccd}
              >
                <Text style={{ color: "#fff", fontWeight: "700" }}>
                  {submitting ? "Đang lưu..." : "Xác thực"}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </AccountPage>
  );
}

const styles = StyleSheet.create({ row: { minHeight: 60, flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10 }, border: { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: "#e5e5e5" }, copy: { flex: 1 }, title: { color: "#292929", fontSize: 12, fontWeight: "600" }, detail: { color: "#888", fontSize: 10, marginTop: 4 }, verified: { color: "#329964", fontSize: 10, fontWeight: "600" }, password: { minHeight: 48, flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: "#fff", borderRadius: 10, borderColor: "#eee", borderWidth: 1, paddingHorizontal: 15 }, passwordText: { fontSize: 12, color: "#333" }, arrow: { fontSize: 23, color: "#aaa" }, note: { color: "#888", fontSize: 11, lineHeight: 17, marginTop: 14 }, modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "center", padding: 20 }, modalCard: { backgroundColor: "#fff", borderRadius: 14, padding: 18 }, modalTitle: { fontSize: 16, fontWeight: "700", color: "#111827", marginBottom: 6 }, modalDesc: { fontSize: 12, color: "#6B7280", lineHeight: 18, marginBottom: 12 }, modalInput: { borderWidth: 1, borderColor: "#D1D5DB", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, marginBottom: 16 }, modalActions: { flexDirection: "row", gap: 10 }, modalBtn: { flex: 1, paddingVertical: 11, borderRadius: 10, alignItems: "center" }, modalBtnCancel: { borderWidth: 1, borderColor: "#D1D5DB" }, modalBtnConfirm: { backgroundColor: "#2563EB" } });
