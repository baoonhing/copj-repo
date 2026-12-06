import Constants from "expo-constants";
import { Platform } from "react-native";

function extractHost(uri?: string | null): string | null {
  if (!uri) return null;
  const cleaned = uri.replace(/^[a-zA-Z]+:\/\//, "");
  const hostPort = cleaned.split("/")[0];
  const host = hostPort.split(":")[0];
  if (!host || host === "localhost" || host === "127.0.0.1") {
    return null;
  }
  return host;
}

export function getApiBaseUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (envUrl) {
    return envUrl.replace(/\/+$/, "");
  }

  const hostUri =
    Constants.expoConfig?.hostUri ??
    (Constants as unknown as { manifest2?: { extra?: { expoGo?: { debuggerHost?: string } } } })
      .manifest2?.extra?.expoGo?.debuggerHost ??
    Constants.linkingUri;

  const lanHost = extractHost(hostUri);
  if (lanHost) {
    return `http://${lanHost}:5000`;
  }

  if (Platform.OS === "web" && typeof window !== "undefined" && window.location?.hostname) {
    return `http://${window.location.hostname}:5000`;
  }

  if (Platform.OS === "android") {
    return "http://10.0.2.2:5000";
  }

  return "http://localhost:5000";
}

export const API_BASE_URL = getApiBaseUrl();

export function getWsUrl(userId?: number | null): string {
  const wsBase = API_BASE_URL.replace(/^http:/, "ws:").replace(/^https:/, "wss:");
  return userId ? `${wsBase}/ws?userId=${userId}` : `${wsBase}/ws`;
}

export function resolveAssetUrl(uri?: string | null): string | undefined {
  if (!uri) return undefined;
  if (uri.startsWith("http://") || uri.startsWith("https://") || uri.startsWith("file://") || uri.startsWith("data:")) {
    return uri;
  }
  if (uri.startsWith("/")) {
    return `${API_BASE_URL}${uri}`;
  }
  return uri;
}

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      signal: init?.signal ?? controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
    });
  } catch (err) {
    const isAbort = (err as Error)?.name === "AbortError";
    throw new Error(
      isAbort
        ? `Quá thời gian kết nối tới máy chủ (${API_BASE_URL}). Hãy chạy bằng "npm start" để bật cả backend cổng 5000.`
        : `Không kết nối được tới máy chủ (${API_BASE_URL}). Hãy chắc chắn đã chạy "npm start" và cùng Wi-Fi.`,
    );
  } finally {
    clearTimeout(timeoutId);
  }

  const text = await response.text();
  let data: any = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text };
    }
  }

  if (!response.ok) {
    const message = data?.error || `Lỗi kết nối máy chủ (${response.status})`;
    throw new Error(message);
  }

  return data as T;
}
