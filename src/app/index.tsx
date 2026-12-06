import { API_BASE_URL, setCurrentUser } from "@/config/api";
import { FontAwesome, Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function LoginEmailScreen({}) {
  const [isLoginMode, setIsLoginMode] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleContinue = async () => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = fullName.trim();

    if (!isLoginMode && cleanName === "") {
      setError("Vui lòng nhập tên người dùng");
      return;
    }

    if (cleanEmail === "") {
      setError("Vui lòng nhập email");
      return;
    }
    if (!cleanEmail.includes("@") || !cleanEmail.includes(".")) {
      setError("Email không hợp lệ");
      return;
    }

    if (password.trim() === "") {
      setError("Vui lòng nhập mật khẩu");
      return;
    }
    if (!isLoginMode && password.trim().length < 4) {
      setError("Mật khẩu phải có ít nhất 4 ký tự");
      return;
    }

    setError("");

    // Nếu đang ở chế độ Đăng nhập -> gọi Backend kiểm tra email + mật khẩu trong SQL Server
    if (isLoginMode) {
      try {
        setLoading(true);
        const response = await fetch(`${API_BASE_URL}/api/user/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: cleanEmail, password }),
        });
        const data = await response.json();

        if (!response.ok) {
          setError(data.message || "Email hoặc mật khẩu không đúng!");
          return;
        }

        // Lưu thông tin tài khoản vừa đăng nhập và vào trang chủ
        setCurrentUser(data.user);
        router.replace("/tabs/homepage");
      } catch (err) {
        setError("Không kết nối được tới server! Hãy kiểm tra API_BASE_URL.");
      } finally {
        setLoading(false);
      }
      return;
    }

    // Nếu đang ở chế độ Tạo tài khoản -> chuyển sang login1 kèm tên, email và mật khẩu
    router.push({
      pathname: "/login1",
      params: { email: cleanEmail, fullName: cleanName, password },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        {/* Tên app */}
        <Text style={styles.title}>Co-work</Text>
        <Text style={styles.subtitle}>
          {isLoginMode ? "Đăng nhập" : "Tạo tài khoản"}
        </Text>
        <Text style={styles.label}>
          {isLoginMode
            ? "Nhập email và mật khẩu đã đăng ký"
            : "Nhập tên, email và mật khẩu của bạn"}
        </Text>

        {/* Ô nhập Tên người dùng (chỉ hiện khi Tạo tài khoản) */}
        {!isLoginMode && (
          <TextInput
            style={styles.input}
            placeholder="Tên người dùng (ví dụ: Nguyễn Văn A)"
            placeholderTextColor="#9ca3af"
            value={fullName}
            onChangeText={setFullName}
          />
        )}

        {/* Ô nhập Email */}
        <TextInput
          style={styles.input}
          placeholder="email@domain.com"
          placeholderTextColor="#9ca3af"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />

        {/* Ô nhập Mật khẩu */}
        <TextInput
          style={styles.input}
          placeholder="Mật khẩu"
          placeholderTextColor="#9ca3af"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
        />
        {error !== "" && <Text style={styles.errorText}>{error}</Text>}

        {/* Nút bấm Tiếp tục / Đăng nhập */}
        <TouchableOpacity
          style={styles.button}
          activeOpacity={0.8}
          onPress={handleContinue}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.buttonText}>
              {isLoginMode ? "Đăng nhập" : "Tiếp tục"}
            </Text>
          )}
        </TouchableOpacity>

        {/* Ô chuyển đổi giữa Tạo tài khoản và Đăng nhập */}
        <TouchableOpacity
          style={styles.switchButton}
          activeOpacity={0.7}
          onPress={() => {
            setIsLoginMode(!isLoginMode);
            setError("");
          }}
        >
          <Text style={styles.switchButtonText}>
            {isLoginMode
              ? "Chưa có tài khoản? Tạo tài khoản mới"
              : "Đã có tài khoản? Đăng nhập"}
          </Text>
        </TouchableOpacity>

        <View style={styles.dividerContainer}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>hoặc</Text>
          <View style={styles.dividerLine} />
        </View>
        {/* tiep tuc voi google */}
        <TouchableOpacity
          style={styles.buttonall}
          activeOpacity={0.8}
          onPress={handleContinue}
        >
          <View style={styles.iconContainer}>
            <Image
              source={require("@/assets/images/tabIcons/Google-icon.png")}
              style={styles.googleIcon}
              resizeMode="contain"
            />
          </View>
          <Text style={styles.buttonText2}>Tiếp tục với Google</Text>
        </TouchableOpacity>
        {/* tiep tuc voi apple*/}
        <TouchableOpacity
          style={styles.buttonall}
          activeOpacity={0.8}
          onPress={handleContinue}
        >
          <View style={styles.iconContainer}>
            <FontAwesome name="apple" size={20} color="#000000" />
          </View>
          <Text style={styles.buttonText2}>Tiếp tục với Apple</Text>
        </TouchableOpacity>
        {/*tiep tuc voi SDT*/}
        <TouchableOpacity
          style={styles.buttonall}
          activeOpacity={0.8}
          onPress={handleContinue}
        >
          <View style={styles.iconContainer}>
            <Ionicons name="call" size={20} color="#000000" />
          </View>
          <Text style={styles.buttonText2}>Tiếp tục với SĐT</Text>
        </TouchableOpacity>
        <Text style={styles.Policy}>
          Khi nhấn tiếp tục bạn sẽ đồng ý với
          <Text style={styles.PolicyBold}> Điều khoản dịch vụ</Text> và
          <Text style={styles.PolicyBold}> Chính sách bảo mật</Text> của chúng tôi
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  container: {
    flexGrow: 1,
    width: "100%",
    paddingHorizontal: 24,
    paddingBottom: 24,
    alignItems: "center",
    backgroundColor: "#ffffff",
  },
  title: {
    fontSize: 32,
    marginTop: 56,
    marginBottom: 11,
    color: "#000000",
    fontFamily: "Semi Bold",
  },
  switchButton: {
    width: "100%",
    height: 44,
    marginTop: 10,
    borderWidth: 1,
    borderColor: "#000000",
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#ffffff",
  },
  switchButtonText: {
    color: "#000000",
    fontSize: 14,
    fontFamily: "Semi Bold",
  },
  subtitle: {
    fontSize: 16,
    fontFamily: "Semi Bold",
    color: "#000000",
    marginTop: 11,
    marginBottom: 2,
  },
  label: {
    fontSize: 14,
    color: "#000000",
    marginTop: 2,
    marginBottom: 16,
    fontFamily: "Regular",
  },
  input: {
    width: "100%",
    height: 48,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 8,
    paddingHorizontal: 16,
    fontSize: 15,
    color: "#000000",
    backgroundColor: "#ffffff",
    marginBottom: 16,
  },
  button: {
    width: "100%",
    height: 48,
    backgroundColor: "#000000",
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  buttonText: {
    color: "#ffffff",
    fontSize: 14,
    fontFamily: "Inter",
  },
  dividerContainer: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    marginVertical: 9.5,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: "#e5e7eb",
  },
  dividerText: {
    marginHorizontal: 8,
    fontSize: 14,
    color: "#6b7280",
  },
  buttonall: {
    width: "100%",
    height: 48,
    backgroundColor: "#e5e7eb",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
    borderColor: "#e5e7eb",
    position: "relative",
  },
  buttonText2: {
    textAlign: "left",
    color: "#000000",
    fontSize: 14,
    fontFamily: "Inter",
    justifyContent: "center",
    marginLeft: 111,
  },
  iconContainer: {
    position: "absolute",
    width: 20,
    height: 20,
    left: 85,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
  },
  googleIcon: {
    width: 20,
    height: 22,
  },
  Policy: {
    width: "90%",
    fontFamily: "Inter",
    fontSize: 12,
    color: "#828282",
    marginTop: 36,
    textAlign: "center",
  },
  PolicyBold: {
    fontFamily: "Semi Bold",
    fontSize: 12,
    color: "#080808",
  },
  errorText: {
    width: "100%",
    color: "red",
    fontSize: 12,
    marginBottom: 8,
  },
});
