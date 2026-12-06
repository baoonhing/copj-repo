import { API_BASE_URL, apiRequest, getWsUrl, resolveAssetUrl } from "@/config/api";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AppState } from "react-native";

export type JobCategory = "Urgency" | "Pet" | "Cleaning" | "Moving" | "More";
export type PostedStatus = "recruiting" | "accepted" | "done";
export type JobLifecycleStatus = "pending" | "accepted" | "doing" | "done";
export type AccountRank = "đồng" | "bạc" | "vàng" | "kim cương";

export interface BackendJob {
  id: number;
  user_id: number;
  worker_id: number | null;
  title: string;
  location: string;
  reward: number;
  job_type: string;
  time_option: string;
  description: string;
  status: JobLifecycleStatus;
  created_at: string;
  experience: string | null;
  images: string[];
  hidden_by_poster: boolean;
  poster_name: string;
  poster_phone: string;
  poster_verified: boolean;
  poster_jobs_done: number;
  worker_name: string | null;
  worker_phone: string | null;
}

export interface TaskItem {
  id: string;
  userId: number;
  category: JobCategory;
  tag: string;
  time?: string;
  price: string;
  title: string;
  desc: string;
  user: string;
  rating: string;
  distance: string;
  isOwn: boolean;
}

export interface PostedJob {
  id: string;
  title: string;
  price: string;
  time: string;
  postedAgo: string;
  urgent?: boolean;
  status: PostedStatus;
  workerName?: string | null;
  taskerAvatar?: any;
  category?: JobCategory;
  location?: string;
  desc?: string;
  rewardNumber?: number;
  jobTypeLabel?: string;
  timeLabel?: string;
  images?: string[];
}

export interface JobDetail {
  id: string;
  userId: number;
  workerId: number | null;
  workerName: string | null;
  status: JobLifecycleStatus;
  poster: string;
  posterVerified: boolean;
  rating: string;
  ratingLabel: string;
  postedAgo: string;
  title: string;
  desc: string;
  urgentText: string;
  pay: number;
  time: string;
  date: string;
  location: string;
  tags: string[];
  images: string[];
}

export interface UserAccount {
  id: number | null;
  name: string;
  phone: string;
  email: string;
  address: string;
  cccd: string;
  avatar: string;
  verified: boolean;
  rating: string;
  rank: AccountRank;
  points: number;
  jobsDone: number;
  totalEarned: number;
}

export interface ImageUploadInput {
  uri: string;
  base64?: string | null;
  mimeType?: string | null;
}

export interface NewJobInput {
  title: string;
  location: string;
  rewardNumber: number;
  jobType: string;
  time: string;
  desc: string;
  images: string[];
  imagePayloads?: ImageUploadInput[];
}

export interface RevenueChartPoint {
  label: string;
  value: number;
  height: number;
}

export interface RevenueTransaction {
  id: number;
  type: "Urgency" | "Pet" | "Cleaning" | "Moving" | "More";
  title: string;
  time: string;
  amount: number;
  code: string;
}

export interface RevenueData {
  total: number;
  growth: number;
  thisMonth: number;
  jobsDone: number;
  chart: RevenueChartPoint[];
  transactions: RevenueTransaction[];
}

export interface ConversationItem {
  id: string;
  peerId: number;
  name: string;
  verified: boolean;
  jobId: number | null;
  jobTitle: string | null;
  lastMessage: string;
  createdAt: string;
  fromMe: boolean;
}

export interface ChatMessageItem {
  id: number;
  sender_id: number;
  receiver_id: number;
  job_id: number | null;
  content: string;
  created_at: string;
  sender_name?: string;
  receiver_name?: string;
}

export interface TopTasker {
  id: string;
  name: string;
  rating: string;
  rank: AccountRank;
  diamond: boolean;
  jobsDone: number;
  online: boolean;
}

const JOB_TYPE_TO_CATEGORY: Record<string, JobCategory> = {
  "Khẩn cấp": "Urgency",
  "Thú cưng": "Pet",
  "Dọn dẹp": "Cleaning",
  "Chuyển đồ": "Moving",
  "Khác": "More",
};

const formatMoney = (n: number) =>
  String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

function computeRank(jobsDone: number): AccountRank {
  if (jobsDone >= 10) return "kim cương";
  if (jobsDone >= 5) return "vàng";
  if (jobsDone >= 2) return "bạc";
  return "đồng";
}

function formatRelativeTime(iso?: string | null): string {
  if (!iso) return "Vừa xong";
  const ts = new Date(iso).getTime();
  if (!Number.isFinite(ts)) return "Vừa xong";
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return "Vừa xong";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour}h ago`;
  const diffDay = Math.floor(diffHour / 24);
  return `${diffDay}d ago`;
}

function buildEmptyRevenue(): RevenueData {
  const now = new Date();
  const chart: RevenueChartPoint[] = [];
  for (let offset = 4; offset >= 0; offset -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    chart.push({
      label: `T${d.getMonth() + 1}`,
      value: 0,
      height: 4,
    });
  }
  return {
    total: 0,
    growth: 0,
    thisMonth: 0,
    jobsDone: 0,
    chart,
    transactions: [],
  };
}

const DEFAULT_AVATAR =
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop&crop=faces";

const INITIAL_ACCOUNT: UserAccount = {
  id: null,
  name: "Tài khoản mới",
  phone: "",
  email: "",
  address: "Ký túc xá khu B",
  cccd: "",
  avatar: DEFAULT_AVATAR,
  verified: false,
  rating: "0.0",
  rank: "đồng",
  points: 0,
  jobsDone: 0,
  totalEarned: 0,
};

interface BackendUser {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  cccd: string;
  address: string;
  verified: boolean;
  rating: string;
  rank: AccountRank;
  points: number;
  jobsDone: number;
  totalEarned: number;
}

function mapUserToAccount(u: BackendUser): UserAccount {
  return {
    id: u.id,
    name: u.full_name,
    phone: u.phone || "Chưa cập nhật",
    email: u.email,
    address: u.address || "Ký túc xá khu B",
    cccd: u.cccd || "",
    avatar: DEFAULT_AVATAR,
    verified: Boolean(u.verified),
    rating: u.rating || "0.0",
    rank: u.rank || "đồng",
    points: Number(u.points || 0),
    jobsDone: Number(u.jobsDone || 0),
    totalEarned: Number(u.totalEarned || 0),
  };
}

interface AppContextValue {
  currentUserId: number | null;
  apiBaseUrl: string;
  wsConnected: boolean;
  jobs: BackendJob[];
  tasks: TaskItem[];
  postedJobs: PostedJob[];
  myAcceptedJobs: BackendJob[];
  jobDetails: Record<string, JobDetail>;
  account: UserAccount;
  revenue: RevenueData;
  conversations: ConversationItem[];
  topTaskers: TopTasker[];
  messageTick: number;
  lastIncomingMessage: ChatMessageItem | null;
  draftEmail: string;
  setDraftEmail: (email: string) => void;
  createAccount: (data: {
    email?: string;
    phone?: string;
    cccd?: string;
    full_name?: string;
  }) => Promise<UserAccount>;
  logout: () => void;
  updateAccount: (patch: Partial<UserAccount>) => Promise<void>;
  refreshAll: () => Promise<void>;
  refreshJobs: () => Promise<void>;
  refreshRevenue: () => Promise<void>;
  refreshConversations: () => Promise<void>;
  addJob: (input: NewJobInput) => Promise<BackendJob>;
  updatePostedJob: (id: string, input: NewJobInput) => Promise<BackendJob>;
  deletePostedJob: (id: string) => Promise<void>;
  transitionJobStatus: (
    id: string,
    action: "accept" | "start" | "complete" | "cancel" | "negotiate",
    extra?: { reward?: number },
  ) => Promise<BackendJob>;
  fetchChatThread: (
    peerId: number,
    jobId?: number | null,
  ) => Promise<{
    peer: { id: number; name: string; verified: boolean } | null;
    messages: ChatMessageItem[];
  }>;
  sendChatMessage: (input: {
    receiverId: number;
    jobId?: number | null;
    content: string;
  }) => Promise<ChatMessageItem>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [account, setAccount] = useState<UserAccount>(INITIAL_ACCOUNT);
  const [draftEmail, setDraftEmail] = useState("");
  const [jobs, setJobs] = useState<BackendJob[]>([]);
  const [revenue, setRevenue] = useState<RevenueData>(() => buildEmptyRevenue());
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [topTaskers, setTopTaskers] = useState<TopTasker[]>([]);
  const [wsConnected, setWsConnected] = useState(false);
  const [messageTick, setMessageTick] = useState(0);
  const [lastIncomingMessage, setLastIncomingMessage] =
    useState<ChatMessageItem | null>(null);

  const userIdRef = useRef<number | null>(null);
  useEffect(() => {
    userIdRef.current = currentUserId;
  }, [currentUserId]);

  const refreshJobs = useCallback(async () => {
    try {
      const res = await apiRequest<{ jobs: BackendJob[] }>("/api/jobs");
      setJobs(res.jobs || []);
    } catch {
      // Server may still be starting or momentarily offline; next sync will retry
    }
  }, []);

  const refreshTopTaskers = useCallback(async () => {
    try {
      const res = await apiRequest<{ taskers: TopTasker[] }>("/api/user/top-taskers");
      setTopTaskers(res.taskers || []);
    } catch {
      // Retry on next sync
    }
  }, []);

  const refreshAccount = useCallback(async (uid?: number | null) => {
    const targetId = uid ?? userIdRef.current;
    if (!targetId) return;
    try {
      const res = await apiRequest<{ user: BackendUser }>(`/api/user/${targetId}`);
      if (res.user) {
        setAccount(mapUserToAccount(res.user));
      }
    } catch (err) {
      console.warn("refreshAccount failed:", (err as Error).message);
    }
  }, []);

  const refreshRevenue = useCallback(async (uid?: number | null) => {
    const targetId = uid ?? userIdRef.current;
    if (!targetId) {
      setRevenue(buildEmptyRevenue());
      return;
    }
    try {
      const res = await apiRequest<RevenueData>(`/api/jobs/revenue/${targetId}`);
      setRevenue(res);
    } catch (err) {
      console.warn("refreshRevenue failed:", (err as Error).message);
    }
  }, []);

  const refreshConversations = useCallback(async (uid?: number | null) => {
    const targetId = uid ?? userIdRef.current;
    if (!targetId) {
      setConversations([]);
      return;
    }
    try {
      const res = await apiRequest<{ conversations: ConversationItem[] }>(
        `/api/messages/conversations/${targetId}`,
      );
      setConversations(res.conversations || []);
    } catch (err) {
      console.warn("refreshConversations failed:", (err as Error).message);
    }
  }, []);

  const refreshAll = useCallback(async () => {
    await Promise.all([
      refreshJobs(),
      refreshTopTaskers(),
      refreshAccount(),
      refreshRevenue(),
      refreshConversations(),
    ]);
  }, [refreshJobs, refreshTopTaskers, refreshAccount, refreshRevenue, refreshConversations]);

  // Initial fetch + periodic fallback sync + foreground sync
  useEffect(() => {
    const initialTimer = setTimeout(() => {
      void refreshAll();
    }, 0);
    const interval = setInterval(() => {
      void refreshJobs();
      if (userIdRef.current) {
        void refreshRevenue(userIdRef.current);
        void refreshConversations(userIdRef.current);
      }
    }, 10000);

    const sub = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        void refreshAll();
      }
    });

    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
      sub.remove();
    };
  }, [refreshAll, refreshJobs, refreshRevenue, refreshConversations]);

  // Real-time WebSocket connection across devices
  useEffect(() => {
    let ws: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let closedByCleanup = false;

    const connect = () => {
      try {
        ws = new WebSocket(getWsUrl(currentUserId));
      } catch {
        setWsConnected(false);
        return;
      }

      ws.onopen = () => {
        setWsConnected(true);
        if (currentUserId) {
          ws?.send(JSON.stringify({ type: "auth", userId: currentUserId }));
        }
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(String(event.data));
          if (msg?.type === "jobs:changed") {
            refreshJobs();
            refreshTopTaskers();
            if (userIdRef.current) {
              refreshRevenue(userIdRef.current);
              refreshAccount(userIdRef.current);
            }
          } else if (msg?.type === "message:new") {
            const incoming = msg.payload?.message as ChatMessageItem | undefined;
            if (incoming) {
              setLastIncomingMessage(incoming);
              setMessageTick((t) => t + 1);
            }
            if (userIdRef.current) {
              refreshConversations(userIdRef.current);
            }
          }
        } catch {
          // ignore invalid frame
        }
      };

      ws.onclose = () => {
        setWsConnected(false);
        if (!closedByCleanup) {
          reconnectTimer = setTimeout(connect, 3000);
        }
      };

      ws.onerror = () => {
        setWsConnected(false);
      };
    };

    connect();

    return () => {
      closedByCleanup = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      ws?.close();
    };
  }, [
    currentUserId,
    refreshJobs,
    refreshTopTaskers,
    refreshRevenue,
    refreshAccount,
    refreshConversations,
  ]);

  const createAccount = async (data: {
    email?: string;
    phone?: string;
    cccd?: string;
    full_name?: string;
  }) => {
    const emailToSend = (data.email ?? draftEmail).trim();
    const res = await apiRequest<{ user: BackendUser }>("/api/user/auth", {
      method: "POST",
      body: JSON.stringify({
        email: emailToSend,
        phone: (data.phone ?? "").trim(),
        cccd: (data.cccd ?? "").trim(),
        full_name: (data.full_name ?? "").trim(),
      }),
    });

    const mapped = mapUserToAccount(res.user);
    setCurrentUserId(res.user.id);
    setAccount(mapped);

    await Promise.all([
      refreshJobs(),
      refreshTopTaskers(),
      refreshRevenue(res.user.id),
      refreshConversations(res.user.id),
    ]);

    return mapped;
  };

  const logout = () => {
    setCurrentUserId(null);
    setAccount(INITIAL_ACCOUNT);
    setDraftEmail("");
    setRevenue(buildEmptyRevenue());
    setConversations([]);
  };

  const updateAccount = async (patch: Partial<UserAccount>) => {
    if (!currentUserId) {
      setAccount((prev) => ({ ...prev, ...patch }));
      return;
    }
    const res = await apiRequest<{ user: BackendUser }>(`/api/user/${currentUserId}`, {
      method: "PUT",
      body: JSON.stringify({
        full_name: patch.name,
        phone: patch.phone,
        email: patch.email,
        address: patch.address,
        cccd: patch.cccd,
      }),
    });
    setAccount(mapUserToAccount(res.user));
  };

  const uploadImagesIfNeeded = async (
    images: string[],
    imagePayloads?: ImageUploadInput[],
  ): Promise<string[]> => {
    const payloadMap = new Map<string, ImageUploadInput>();
    for (const p of imagePayloads ?? []) {
      payloadMap.set(p.uri, p);
    }

    const uploadedUrls: string[] = [];
    for (const uri of images) {
      if (uri.startsWith("/uploads/") || uri.startsWith("http://") || uri.startsWith("https://")) {
        uploadedUrls.push(
          uri.startsWith(`${API_BASE_URL}/uploads/`)
            ? uri.slice(API_BASE_URL.length)
            : uri,
        );
        continue;
      }
      const item = payloadMap.get(uri);
      if (item?.base64) {
        const res = await apiRequest<{ url: string }>("/api/upload", {
          method: "POST",
          body: JSON.stringify({
            base64: item.base64,
            mimeType: item.mimeType || "image/jpeg",
          }),
        });
        uploadedUrls.push(res.url);
      }
    }
    return uploadedUrls;
  };

  const addJob = async (input: NewJobInput) => {
    if (!currentUserId) {
      throw new Error("Vui lòng đăng nhập trước khi đăng việc");
    }
    const uploadedImages = await uploadImagesIfNeeded(input.images, input.imagePayloads);
    const res = await apiRequest<{ job: BackendJob }>("/api/jobs", {
      method: "POST",
      body: JSON.stringify({
        user_id: currentUserId,
        title: input.title.trim(),
        location: input.location.trim(),
        reward: input.rewardNumber,
        job_type: input.jobType || "Khác",
        time_option: input.time || "",
        description: input.desc.trim(),
        images: uploadedImages,
      }),
    });
    await refreshJobs();
    return res.job;
  };

  const updatePostedJob = async (id: string, input: NewJobInput) => {
    if (!currentUserId) {
      throw new Error("Vui lòng đăng nhập");
    }
    const uploadedImages = await uploadImagesIfNeeded(input.images, input.imagePayloads);
    const res = await apiRequest<{ job: BackendJob }>(`/api/jobs/${id}`, {
      method: "PUT",
      body: JSON.stringify({
        user_id: currentUserId,
        title: input.title.trim(),
        location: input.location.trim(),
        reward: input.rewardNumber,
        job_type: input.jobType || "Khác",
        time_option: input.time || "",
        description: input.desc.trim(),
        images: uploadedImages,
      }),
    });
    await refreshJobs();
    return res.job;
  };

  const deletePostedJob = async (id: string) => {
    if (!currentUserId) return;
    await apiRequest(`/api/jobs/${id}?userId=${currentUserId}`, {
      method: "DELETE",
    });
    await refreshJobs();
  };

  const transitionJobStatus = async (
    id: string,
    action: "accept" | "start" | "complete" | "cancel" | "negotiate",
    extra?: { reward?: number },
  ) => {
    if (!currentUserId) {
      throw new Error("Vui lòng đăng nhập để thực hiện thao tác này");
    }
    const res = await apiRequest<{ job: BackendJob }>(`/api/jobs/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({
        user_id: currentUserId,
        action,
        ...(extra ?? {}),
      }),
    });
    await Promise.all([
      refreshJobs(),
      refreshRevenue(currentUserId),
      refreshAccount(currentUserId),
      refreshTopTaskers(),
    ]);
    return res.job;
  };

  const fetchChatThread = async (peerId: number, jobId?: number | null) => {
    if (!currentUserId) {
      return { peer: null, messages: [] };
    }
    const jobQuery = jobId ? `&jobId=${jobId}` : "";
    return apiRequest<{
      peer: { id: number; name: string; verified: boolean } | null;
      messages: ChatMessageItem[];
    }>(`/api/messages/thread?userId=${currentUserId}&peerId=${peerId}${jobQuery}`);
  };

  const sendChatMessage = async ({
    receiverId,
    jobId,
    content,
  }: {
    receiverId: number;
    jobId?: number | null;
    content: string;
  }) => {
    if (!currentUserId) {
      throw new Error("Vui lòng đăng nhập để nhắn tin");
    }
    const res = await apiRequest<{ message: ChatMessageItem }>("/api/messages", {
      method: "POST",
      body: JSON.stringify({
        sender_id: currentUserId,
        receiver_id: receiverId,
        job_id: jobId ?? null,
        content,
      }),
    });
    await refreshConversations(currentUserId);
    return res.message;
  };

  const tasks = useMemo<TaskItem[]>(() => {
    return jobs
      .filter((j) => j.status === "pending")
      .map((j) => {
        const category = JOB_TYPE_TO_CATEGORY[j.job_type] ?? "More";
        const isUrgent = category === "Urgency" || j.time_option === "Ngay bây giờ";
        const timeTag = j.time_option || (isUrgent ? "Khẩn cấp" : "Linh hoạt");
        const posterRank = computeRank(j.poster_jobs_done);
        const posterRating = j.poster_jobs_done > 0 ? "5.0" : "0.0";
        return {
          id: String(j.id),
          userId: j.user_id,
          category,
          tag: isUrgent ? `Khẩn cấp - ${timeTag}` : timeTag,
          time: formatRelativeTime(j.created_at),
          price: `${formatMoney(j.reward)}đ`,
          title: j.title,
          desc: j.description || "Không có mô tả chi tiết.",
          user: j.user_id === currentUserId ? `${j.poster_name} (Bạn)` : j.poster_name,
          rating: `${posterRating} (${posterRank})`,
          distance: j.location ? j.location.split("\n")[0] : "Gần bạn",
          isOwn: j.user_id === currentUserId,
        };
      });
  }, [jobs, currentUserId]);

  const postedJobs = useMemo<PostedJob[]>(() => {
    if (!currentUserId) return [];
    return jobs
      .filter((j) => j.user_id === currentUserId)
      .map((j) => {
        const category = JOB_TYPE_TO_CATEGORY[j.job_type] ?? "More";
        const isUrgent = category === "Urgency" || j.time_option === "Ngay bây giờ";
        const timeTag = j.time_option || (isUrgent ? "Khẩn cấp" : "Linh hoạt");
        const postedStatus: PostedStatus =
          j.status === "done"
            ? "done"
            : j.status === "accepted" || j.status === "doing"
              ? "accepted"
              : "recruiting";

        return {
          id: String(j.id),
          title: j.title,
          price: `${formatMoney(j.reward)}đ`,
          time: isUrgent ? `KHẨN CẤP - ${timeTag}` : timeTag,
          postedAgo: formatRelativeTime(j.created_at),
          urgent: isUrgent,
          status: postedStatus,
          workerName: j.worker_name,
          category,
          location: j.location,
          desc: j.description,
          rewardNumber: j.reward,
          jobTypeLabel: j.job_type,
          timeLabel: j.time_option,
          images: j.images
            .map((img) => resolveAssetUrl(img))
            .filter((img): img is string => Boolean(img)),
        };
      });
  }, [jobs, currentUserId]);

  const myAcceptedJobs = useMemo<BackendJob[]>(() => {
    if (!currentUserId) return [];
    return jobs.filter((j) => j.worker_id === currentUserId);
  }, [jobs, currentUserId]);

  const jobDetails = useMemo<Record<string, JobDetail>>(() => {
    const map: Record<string, JobDetail> = {};
    for (const j of jobs) {
      const category = JOB_TYPE_TO_CATEGORY[j.job_type] ?? "More";
      const isUrgent = category === "Urgency" || j.time_option === "Ngay bây giờ";
      const timeTag = j.time_option || (isUrgent ? "Khẩn cấp" : "Linh hoạt");
      const posterRank = computeRank(j.poster_jobs_done);
      const posterRating = j.poster_jobs_done > 0 ? "5.0" : "0.0";
      const cleanLocation = (j.location || "").replace(/\s*\n\s*/g, ", ").trim();

      map[String(j.id)] = {
        id: String(j.id),
        userId: j.user_id,
        workerId: j.worker_id,
        workerName: j.worker_name,
        status: j.status,
        poster: j.poster_name,
        posterVerified: j.poster_verified,
        rating: posterRating,
        ratingLabel: posterRank,
        postedAgo: `Đã đăng tải ${formatRelativeTime(j.created_at)}`,
        title: j.title,
        desc: j.description || "Không có mô tả chi tiết.",
        urgentText: isUrgent ? `KHẨN CẤP - ${timeTag}` : timeTag,
        pay: j.reward,
        time: timeTag,
        date: j.created_at
          ? new Date(j.created_at).toLocaleDateString("vi-VN")
          : "Hôm nay",
        location: cleanLocation || "Ký túc xá ĐHQG TP Hồ Chí Minh",
        tags: [j.job_type || "Khác", timeTag],
        images: j.images
          .map((img) => resolveAssetUrl(img))
          .filter((img): img is string => Boolean(img)),
      };
    }
    return map;
  }, [jobs]);

  return (
    <AppContext.Provider
      value={{
        currentUserId,
        apiBaseUrl: API_BASE_URL,
        wsConnected,
        jobs,
        tasks,
        postedJobs,
        myAcceptedJobs,
        jobDetails,
        account,
        revenue,
        conversations,
        topTaskers,
        messageTick,
        lastIncomingMessage,
        draftEmail,
        setDraftEmail,
        createAccount,
        logout,
        updateAccount,
        refreshAll,
        refreshJobs,
        refreshRevenue: () => refreshRevenue(currentUserId),
        refreshConversations: () => refreshConversations(currentUserId),
        addJob,
        updatePostedJob,
        deletePostedJob,
        transitionJobStatus,
        fetchChatThread,
        sendChatMessage,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppStore() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useAppStore must be used within AppProvider");
  }
  return ctx;
}
