// ĐỔI ĐỊA CHỈ NÀY thành link Port Forwarding (https://xxxx-5000....devtunnels.ms)
// hoặc IP Wi-Fi máy tính của bạn (ví dụ: http://192.168.1.10:5000) khi test trên điện thoại!
export const API_BASE_URL = "https://cjkc57wg-5000.asse.devtunnels.ms";

export interface UserProfile {
  id: number;
  full_name: string;
  email: string;
  phone?: string | null;
  cccd?: string | null;
  address?: string | null;
  created_at?: string;
}

let currentUser: UserProfile | null = null;

export const setCurrentUser = (user: UserProfile | null) => {
  currentUser = user;
};

export const getCurrentUser = (): UserProfile | null => {
  return currentUser;
};
