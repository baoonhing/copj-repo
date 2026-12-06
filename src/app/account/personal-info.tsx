import { AccountCard, AccountPage, PrimaryButton, SectionLabel } from "@/components/account/AccountPage";
import { API_BASE_URL, getCurrentUser, setCurrentUser } from "@/config/api";
import { useState } from "react";
import { Alert, StyleSheet, Text, TextInput, View } from "react-native";

export default function PersonalInfoScreen() {
  const user = getCurrentUser();
  const fields = [
    { key: "name", label: "Họ và tên", initial: user?.full_name || "" },
    { key: "phone", label: "Số điện thoại", initial: user?.phone || "", keyboardType: "phone-pad" as const },
    { key: "email", label: "Email", initial: user?.email || "", keyboardType: "email-address" as const },
    { key: "address", label: "Địa chỉ", initial: user?.address || "" },
  ];
  const [values, setValues] = useState(Object.fromEntries(fields.map((field) => [field.key, field.initial])));
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!user?.id) {
      Alert.alert("Lỗi", "Không tìm thấy thông tin tài khoản đang đăng nhập.");
      return;
    }
    try {
      setSaving(true);
      const response = await fetch(`${API_BASE_URL}/api/user/${user.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: values.name,
          phone: values.phone,
          email: values.email,
          address: values.address,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        Alert.alert("Lỗi", data.message || "Không thể lưu thay đổi.");
        return;
      }
      setCurrentUser(data.user);
      Alert.alert("Đã lưu", "Thông tin cá nhân của bạn đã được lưu vào cơ sở dữ liệu!");
    } catch (err) {
      Alert.alert("Lỗi", "Không kết nối được tới server!");
    } finally {
      setSaving(false);
    }
  };
  return (
    <AccountPage title="Thông tin cá nhân" subtitle="Thông tin này giúp mọi người nhận biết và liên hệ với bạn khi cần.">
      <SectionLabel>THÔNG TIN CỦA BẠN</SectionLabel>
      <AccountCard>
        {fields.map((field, index) => (
          <View key={field.key} style={[styles.field, index !== fields.length - 1 && styles.border]}>
            <Text style={styles.label}>{field.label}</Text>
            <TextInput
              value={values[field.key]}
              onChangeText={(value) => setValues((current) => ({ ...current, [field.key]: value }))}
              keyboardType={field.keyboardType ?? "default"}
              autoCapitalize={field.key === "email" ? "none" : "words"}
              style={styles.input}
              placeholderTextColor="#aaa"
            />
          </View>
        ))}
      </AccountCard>
      <Text style={styles.note}>Số điện thoại và email chỉ được dùng để liên hệ về công việc và tài khoản.</Text>
      <PrimaryButton title={saving ? "Đang lưu..." : "Lưu thay đổi"} onPress={handleSave} />
    </AccountPage>
  );
}

const styles = StyleSheet.create({
  field: { paddingVertical: 11 }, border: { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: "#e5e5e5" },
  label: { color: "#777", fontSize: 11, marginBottom: 5 },
  input: { padding: 0, color: "#222", fontSize: 14, minHeight: 22 },
  note: { color: "#888", fontSize: 11, lineHeight: 17, marginBottom: 12 },
});
