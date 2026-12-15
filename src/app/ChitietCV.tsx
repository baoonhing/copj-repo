import { API_BASE_URL, getCurrentUser } from '@/config/api';
import { getRatingInfo } from '@/utils/ratingRank';
import { formatTimeAgo } from '@/utils/timeAgo';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const COLORS = {
  green: '#2E9E00',
  greenBtn: '#C8F59A',
  greenBorder: '#9ADB5A',
  greenText: '#2B6A00',
  urgentBg: '#FFD6D6',
  urgentText: '#D40000',
  gray: '#8A8A8A',
  line: '#E6E6E6',
  star: '#F5A623',
  blue: '#3B7DDD',
};

const formatMoney = (n: number | string) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

const JOBS_DATA: Record<string, any> = {
  '1': {
    id: '1',
    poster: 'Phương Vy',
    rating: '4.9',
    ratingLabel: 'vàng',
    postedAgo: 'Đã đăng tải 5 phút trước',
    title: 'Nhận hàng Shopee ở cổng sau KTX khu B',
    desc: 'Cần một bạn lấy giúp mình đơn hàng shopee 3107 mang lên trước phòng 409 tòa D4 giúp mình',
    urgentText: 'KHẨN CẤP - trước 15h00',
    pay: 30000,
    time: '14h45 - 15h',
    date: 'Hôm nay',
    location: 'KTX khu B ĐHQG TP Hồ Chí Minh',
    tags: ['Nhận hàng', 'Không yêu cầu kinh nghiệm'],
  },
  '2': {
    id: '2',
    poster: 'Minh Anh',
    rating: '5.0',
    ratingLabel: 'vàng',
    postedAgo: 'Đã đăng tải 20 phút trước',
    title: 'Dắt cún đi dạo tại công viên KTX',
    desc: 'Bé Poodle nhà mình cần đi dạo tầm 30-45 phút quanh Làng Đại học.',
    urgentText: 'Hẹn trước - 16g00',
    pay: 150000,
    time: '16h00 - 17h',
    date: '22/12/2026',
    location: 'Công viên KTX khu B ĐHQG TP Hồ Chí Minh',
    tags: ['Thú cưng', 'Yêu động vật'],
  },
  '3': {
    id: '3',
    poster: 'Nguyễn Thùy',
    rating: '5.0',
    ratingLabel: 'kim cương',
    postedAgo: 'Đã đăng tải 33 phút trước',
    title: 'Phụ chuyển phòng trọ',
    desc: 'Vì đồ đạc trong phòng nhiều, mình cần 1 bạn hỗ trợ dọn phòng trọ.',
    urgentText: 'Hẹn trước - 8h00',
    pay: 75000,
    time: '8h00 - 11h',
    date: '15/11/2026',
    location: 'KTX khu A ĐHQG TP Hồ Chí Minh',
    tags: ['Chuyển đồ', 'Cần sức khỏe'],
  },
  '4': {
    id: '4',
    poster: 'Bảo Nhi',
    rating: '5.0',
    ratingLabel: 'kim cương',
    postedAgo: 'Đã đăng tải 39 phút trước',
    title: 'Phụ tìm người dọn vệ sinh căn hộ',
    desc: 'Tìm 1 bạn hỗ trợ dọn vệ sinh nhà ở, yêu cầu kỹ tính, gọn gàng và sạch sẽ.',
    urgentText: 'Hẹn trước - 12g00',
    pay: 120000,
    time: '12h00 - 15h',
    date: '17/11/2026',
    location: 'Chung cư Làng Đại học, TP Thủ Đức',
    tags: ['Dọn dẹp', 'Gọn gàng'],
  },
};

const STATUS_META = {
  open: { text: 'Đang chờ người nhận', bg: '#EEF4FF', color: '#3B7DDD' },
  accepted: { text: 'Đã nhận việc', bg: '#EAFBD6', color: '#2B6A00' },
  doing: { text: 'Đang thực hiện', bg: '#FFF3D6', color: '#B26B00' },
  pending_confirm: { text: 'Chờ người đăng xác nhận', bg: '#FFF3D6', color: '#B26B00' },
  done: { text: 'Đã hoàn thành', bg: '#E8E8E8', color: '#555' },
};

const CANCEL_REASONS = [
  'Bận việc đột xuất',
  'Không kịp thời gian',
  'Giá chưa phù hợp',
  'Lý do khác',
];

const STEPS = [
  { key: 'accepted', label: 'Đã nhận' },
  { key: 'doing', label: 'Thực hiện' },
  { key: 'done', label: 'Hoàn thành' },
];

const Avatar = ({ name, size = 48 }: { name: string; size?: number }) => (
  <View
    style={{
      width: size,
      height: size,
      borderRadius: size / 2,
      backgroundColor: '#3A3A3A',
      alignItems: 'center',
      justifyContent: 'center',
    }}
  >
    <Text style={{ color: '#fff', fontWeight: '700', fontSize: size * 0.4 }}>
      {name
        .split(' ')
        .map((w) => w[0])
        .join('')
        .slice(0, 2)}
    </Text>
  </View>
);

function Sheet({
  visible,
  onClose,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <TouchableOpacity activeOpacity={1} style={styles.backdrop} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.sheetHandle} />
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export default function ChitietCVScreen() {
  const params = useLocalSearchParams();
  const jobId = (params.id as string) || '1';
  const shouldOpenFeedback = params.openFeedback === '1';
  const isDbJob = /^\d+$/.test(jobId);
  const [fbModal, setFbModal] = useState(false);
  const [fbStars, setFbStars] = useState(5);
  const [fbComment, setFbComment] = useState('');
  const [fbImages, setFbImages] = useState<string[]>([]);
  const [jobFeedbacks, setJobFeedbacks] = useState<any[]>([]);

  const loadJobFeedbacks = () => {
    if (!isDbJob) return;
    fetch(`${API_BASE_URL}/api/feedbacks?jobId=${jobId}`)
      .then((r) => r.json())
      .then((rows) => {
        if (Array.isArray(rows)) setJobFeedbacks(rows);
      })
      .catch(() => {});
  };
  const [job, setJob] = useState<any>(
    isDbJob
      ? {
          id: jobId,
          user_id: null,
          poster: 'Đang tải...',
          rating: '0.0 (mới)',
          postedAgo: '',
          title: 'Đang tải chi tiết công việc...',
          desc: '',
          urgentText: 'CÔNG VIỆC',
          pay: 0,
          time: '',
          date: '',
          location: '',
          tags: [] as string[],
          images: [] as string[],
        }
      : JOBS_DATA[jobId] || JOBS_DATA['1']
  );

  useEffect(() => {
    if (!isDbJob) return;
    fetch(`${API_BASE_URL}/api/jobs/${jobId}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Lỗi tải dữ liệu');
        return data;
      })
      .then((row) => {
        let parsedImages: string[] = [];
        if (row.images) {
          try {
            parsedImages = JSON.parse(row.images);
          } catch {}
        }
        setJob({
          id: String(row.id),
          user_id: row.user_id,
          worker_id: row.worker_id,
          poster: row.poster_name || 'Người dùng',
          verified: Boolean(row.poster_cccd && String(row.poster_cccd).trim() !== ''),
          rating: getRatingInfo(row.poster_rating).label,
          ratingColor: getRatingInfo(row.poster_rating).color,
          postedAgo: formatTimeAgo(row.created_at),
          title: row.title || '',
          desc: row.description || 'Không có mô tả thêm.',
          urgentText: row.job_type ? `${row.job_type.toUpperCase()} - ${row.time_option || 'Linh hoạt'}` : 'CÔNG VIỆC',
          pay: Number(row.reward || 0),
          time: row.time_option || 'Ngay bây giờ',
          date: '',
          location: row.location || 'Chưa cập nhật địa điểm',
          tags: [row.job_type || 'Khác', row.experience || 'Không yêu cầu kinh nghiệm'],
          images: Array.isArray(parsedImages) ? parsedImages : [],
        });
        if (row.status === 'accepted' || row.status === 'doing' || row.status === 'pending_confirm' || row.status === 'done') {
          setStatus(row.status);
        } else {
          setStatus('open');
        }
        loadJobFeedbacks();
        const me = getCurrentUser();
        if (me?.id) {
          fetch(`${API_BASE_URL}/api/feedbacks/check?jobId=${jobId}&fromUserId=${me.id}`)
            .then((r) => r.json())
            .then((d) => {
              if (d.exists) {
                setRated(true);
              } else if (shouldOpenFeedback) {
                setFbModal(true);
              }
            })
            .catch(() => {});
        }
      })
      .catch((err) => {
        setJob((prev: any) => ({
          ...prev,
          title: 'Không tải được chi tiết công việc',
          desc: err?.message || 'Vui lòng kiểm tra lại kết nối Backend.',
        }));
      });
  }, [jobId, isDbJob]);

  const [status, setStatus] = useState<'open' | 'accepted' | 'doing' | 'pending_confirm' | 'done'>('open');
  const [saved, setSaved] = useState(false);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [sheet, setSheet] = useState<'accept' | 'cancel' | 'finish' | 'chat' | 'rate' | null>(null);
  const [cancelReason, setCancelReason] = useState<string | null>(null);
  const [agreedPay, setAgreedPay] = useState<number | null>(null);
  const [rating, setRating] = useState(5);
  const [rated, setRated] = useState(false);
  const [toast, setToast] = useState('');
  const [messages, setMessages] = useState([
    { id: 'm0', from: 'them', text: 'Chào bạn, bạn cần hỏi gì về công việc này không?' },
  ]);
  const [draft, setDraft] = useState('');
  const toastTimer = useRef<any>(null);
  const chatScroll = useRef<any>(null);

  const pay = agreedPay || job.pay;
  const meta = STATUS_META[status];

  const showToast = (text: string) => {
    setToast(text);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2200);
  };

  const handleBack = () => {
    router.back();
  };

  const toggleSave = () => {
    setSaved((s) => !s);
    showToast(saved ? 'Đã bỏ lưu công việc' : 'Đã lưu công việc');
  };

  const confirmAccept = async () => {
    const user = getCurrentUser();
    if (!user?.id) {
      Alert.alert("Thông báo", "Vui lòng đăng nhập để nhận việc!");
      return;
    }
    if (isDbJob) {
      try {
        const res = await fetch(`${API_BASE_URL}/api/jobs/${jobId}/accept`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ worker_id: user.id }),
        });
        const data = await res.json();
        if (!res.ok) {
          Alert.alert("Không thể nhận việc", data.message || "Có lỗi xảy ra.");
          setSheet(null);
          return;
        }
      } catch {
        Alert.alert("Lỗi", "Không kết nối được tới server!");
        return;
      }
    }
    setSheet(null);
    setStatus('accepted');
    showToast('Đã nhận việc. Hãy có mặt đúng giờ nhé!');
  };

  const openCancel = () => {
    setCancelReason(null);
    setSheet('cancel');
  };

  const confirmCancel = () => {
    if (!cancelReason) {
      Alert.alert('Chọn lý do', 'Vui lòng chọn lý do huỷ nhận việc.');
      return;
    }
    setSheet(null);
    setStatus('open');
    showToast('Đã huỷ nhận việc');
  };

  const startJob = () => {
    setStatus('doing');
    if (isDbJob) {
      fetch(`${API_BASE_URL}/api/jobs/${jobId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'doing' }),
      }).catch(() => {});
    }
    showToast('Bắt đầu thực hiện công việc');
  };

  const confirmFinish = () => {
    setStatus('pending_confirm');
    setSheet(null);
    if (isDbJob) {
      fetch(`${API_BASE_URL}/api/jobs/${jobId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'pending_confirm' }),
      }).catch(() => {});
    }
    Alert.alert('Đã gửi yêu cầu', 'Đang đợi xác nhận hoàn thành từ người đăng việc.');
  };

  const confirmOwnerDone = () => {
    setStatus('done');
    if (isDbJob) {
      fetch(`${API_BASE_URL}/api/jobs/${jobId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'done' }),
      }).catch(() => {});
    }
    Alert.alert('Giải ngân thành công', 'Bạn đã giải ngân thù lao thành công! Hãy đánh giá người làm.', [
      { text: 'Đánh giá ngay', onPress: () => setFbModal(true) },
    ]);
  };

  const handlePickFbImage = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.4,
      base64: true,
    });
    if (!res.canceled && res.assets[0]) {
      const a = res.assets[0];
      const uri = a.base64 ? `data:image/jpeg;base64,${a.base64}` : a.uri;
      setFbImages((prev) => [...prev, uri].slice(0, 3));
    }
  };

  const handleSubmitFeedback = async () => {
    const me = getCurrentUser();
    if (!me?.id) return;
    const toUserId = isOwner ? job.worker_id : job.user_id;
    if (!toUserId) {
      setFbModal(false);
      return;
    }
    try {
      const res = await fetch(`${API_BASE_URL}/api/feedbacks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          job_id: Number(jobId),
          from_user_id: me.id,
          to_user_id: Number(toUserId),
          rating: fbStars,
          comment: fbComment.trim(),
          images: fbImages,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setFbModal(false);
        Alert.alert('Thông báo', err.message || 'Không gửi được đánh giá.');
        return;
      }
      setRated(true);
      setFbModal(false);
      setFbComment('');
      setFbImages([]);
      loadJobFeedbacks();
      Alert.alert('Cảm ơn bạn', 'Đánh giá của bạn đã được lưu!');
    } catch {
      Alert.alert('Lỗi', 'Không gửi được đánh giá.');
    }
  };

  const submitRating = () => {
    setRated(true);
    setSheet(null);
    showToast(`Cảm ơn bạn đã đánh giá ${rating} sao`);
  };

  const openChat = () => {
    setSheet('chat');
  };

  const sendMessage = (text: string, offer?: number) => {
    const t = (text || '').trim();
    if (!t) return;
    setMessages((m) => [...m, { id: 'me' + Date.now(), from: 'me', text: t }]);
    setDraft('');
    setTimeout(() => {
      if (offer) {
        setAgreedPay(offer);
        setMessages((m) => [
          ...m,
          {
            id: 'th' + Date.now(),
            from: 'them',
            text: `Ok bạn, mình đồng ý mức ${formatMoney(offer)} vnd nhé!`,
          },
        ]);
        showToast(`Thù lao mới: ${formatMoney(offer)} vnd`);
      } else {
        setMessages((m) => [
          ...m,
          { id: 'th' + Date.now(), from: 'them', text: 'Mình đã nhận được tin nhắn, bạn đợi chút nhé!' },
        ]);
      }
    }, 900);
    setTimeout(() => chatScroll.current?.scrollToEnd({ animated: true }), 100);
  };

  const isOwner = Boolean(getCurrentUser()?.id && job.user_id && getCurrentUser()?.id === job.user_id);

  const renderActions = () => {
    if (isOwner) {
      if (status === 'pending_confirm') {
        return (
          <TouchableOpacity style={styles.primaryBtn} onPress={confirmOwnerDone} activeOpacity={0.8}>
            <Ionicons name="checkmark-done-circle" size={22} color={COLORS.greenText} />
            <Text style={[styles.primaryBtnText, { marginLeft: 8 }]}>Xác nhận hoàn thành</Text>
          </TouchableOpacity>
        );
      }
      return (
        <View>
          <View style={{ padding: 14, borderRadius: 12, backgroundColor: '#f3f4f6', alignItems: 'center', marginTop: 12 }}>
            <Text style={{ color: '#4b5563', fontWeight: '600', fontSize: 14 }}>
              {status === 'done' ? 'Công việc này đã hoàn thành' : 'Đây là công việc bạn đã đăng'}
            </Text>
          </View>
          {status === 'done' && !rated && (
            <TouchableOpacity style={[styles.secondaryBtn, { marginTop: 12 }]} onPress={() => setFbModal(true)}>
              <Text style={styles.secondaryBtnText}>Đánh giá tasker</Text>
            </TouchableOpacity>
          )}
        </View>
      );
    }
    if (status === 'pending_confirm') {
      return (
        <View style={{ padding: 14, borderRadius: 12, backgroundColor: '#FFF3D6', alignItems: 'center', marginTop: 12 }}>
          <Text style={{ color: '#B26B00', fontWeight: '600', fontSize: 14 }}>
            Đang đợi xác nhận hoàn thành từ người đăng việc
          </Text>
        </View>
      );
    }
    if (status === 'open') {
      return (
        <TouchableOpacity style={styles.primaryBtn} onPress={() => setSheet('accept')} activeOpacity={0.8}>
          <Text style={styles.primaryBtnText}>Nhận thực hiện công việc</Text>
        </TouchableOpacity>
      );
    }
    if (status === 'accepted') {
      return (
        <View>
          <TouchableOpacity style={styles.primaryBtn} onPress={startJob} activeOpacity={0.8}>
            <Ionicons name="play-circle" size={22} color={COLORS.greenText} />
            <Text style={[styles.primaryBtnText, { marginLeft: 8 }]}>Bắt đầu thực hiện</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.dangerBtn} onPress={openCancel} activeOpacity={0.8}>
            <Text style={styles.dangerBtnText}>Huỷ nhận việc</Text>
          </TouchableOpacity>
        </View>
      );
    }
    if (status === 'doing') {
      return (
        <TouchableOpacity style={styles.primaryBtn} onPress={() => setSheet('finish')} activeOpacity={0.8}>
          <Ionicons name="checkmark-done-circle" size={22} color={COLORS.greenText} />
          <Text style={[styles.primaryBtnText, { marginLeft: 8 }]}>Hoàn thành công việc</Text>
        </TouchableOpacity>
      );
    }
    return (
      <View>
        <View style={[styles.primaryBtn, styles.primaryBtnDone]}>
          <Ionicons name="checkmark-circle" size={22} color="#666" />
          <Text style={[styles.primaryBtnText, { color: '#666', marginLeft: 8 }]}>
            Công việc đã hoàn thành
          </Text>
        </View>
        {!rated && (
          <TouchableOpacity style={[styles.secondaryBtn, { marginTop: 12 }]} onPress={() => setFbModal(true)}>
            <Text style={styles.secondaryBtnText}>
              {isOwner ? 'Đánh giá người nhận' : 'Đánh giá người đăng'}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  const stepIndex = status === 'accepted' ? 0 : status === 'doing' ? 1 : status === 'done' ? 2 : -1;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.headerBtn}>
          <Ionicons name="chevron-back" size={26} color="#222" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Chi tiết công việc</Text>
        <TouchableOpacity onPress={toggleSave} style={styles.headerBtn}>
          <Ionicons name={saved ? 'bookmark' : 'bookmark-outline'} size={24} color="#222" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Người đăng */}
        <View style={styles.posterRow}>
          <Avatar name={job.poster} />
          <Text style={styles.posterName}>{job.poster}</Text>
          {job.verified !== false && (
            <Ionicons name="checkmark-circle" size={16} color={COLORS.blue} style={{ marginLeft: 4 }} />
          )}
          <Ionicons name="star" size={13} color={job.ratingColor || COLORS.star} style={{ marginLeft: 14 }} />
          <Text style={[styles.ratingText, { color: job.ratingColor || COLORS.star }]}>
            {' '}
            {job.ratingLabel ? `${job.rating} (${job.ratingLabel})` : job.rating}
          </Text>
        </View>
        <Text style={styles.postedAgo}>{job.postedAgo}</Text>

        {/* Trạng thái công việc */}
        <View style={[styles.statusPill, { backgroundColor: meta.bg }]}>
          <View style={[styles.statusDot, { backgroundColor: meta.color }]} />
          <Text style={[styles.statusText, { color: meta.color }]}>{meta.text}</Text>
        </View>

        {/* Thanh tiến trình (hiện sau khi nhận việc) */}
        {status !== 'open' && (
          <View style={styles.stepper}>
            {STEPS.map((s, i) => {
              const active = i <= stepIndex;
              return (
                <View key={s.key} style={styles.stepItem}>
                  <View style={[styles.stepCircle, active && styles.stepCircleActive]}>
                    {active ? (
                      <Ionicons name="checkmark" size={14} color="#fff" />
                    ) : (
                      <Text style={styles.stepNum}>{i + 1}</Text>
                    )}
                  </View>
                  <Text style={[styles.stepLabel, active && { color: COLORS.greenText, fontWeight: '700' }]}>
                    {s.label}
                  </Text>
                </View>
              );
            })}
          </View>
        )}

        <Text style={styles.jobTitle}>{job.title}</Text>
        <Text style={styles.jobDesc}>{job.desc}</Text>

        {Array.isArray(job.images) && job.images.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
            {job.images.map((uri: string, idx: number) => (
              <Image
                key={`${uri}-${idx}`}
                source={{ uri }}
                style={{ width: 120, height: 120, borderRadius: 10, marginRight: 10, backgroundColor: '#f3f4f6' }}
              />
            ))}
          </ScrollView>
        )}

        {status !== 'done' && (
          <View style={styles.urgentChip}>
            <Text style={styles.urgentText}>{job.urgentText}</Text>
          </View>
        )}

        <View style={styles.divider} />

        <View style={styles.row}>
          <Text style={styles.label}>Thù lao công việc</Text>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.value}>{formatMoney(pay)} vnd</Text>
            {agreedPay ? <Text style={styles.agreedText}>Đã thoả thuận</Text> : null}
          </View>
        </View>

        <View style={[styles.row, { marginTop: 8 }]}>
          <Text style={styles.label}>Phí dịch vụ (10%)</Text>
          <Text style={{ fontSize: 14, color: '#6b7280', fontWeight: '600' }}>
            {isOwner ? '+' : '-'}{formatMoney(Math.round(pay * 0.1))} vnd
          </Text>
        </View>

        <View style={[styles.row, { marginTop: 8 }]}>
          <Text style={[styles.label, { fontWeight: '700', color: '#111827' }]}>
            {isOwner ? 'Tổng tiền chi trả' : 'Tổng tiền nhận được'}
          </Text>
          <Text style={[styles.value, { fontSize: 16 }]}>
            {formatMoney(isOwner ? pay + Math.round(pay * 0.1) : pay - Math.round(pay * 0.1))} vnd
          </Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.row}>
          <Text style={styles.label}>Thời gian thực hiện:</Text>
          <View>
            <Text style={styles.value}>{job.time}</Text>
            {job.date ? <Text style={styles.value}>{job.date}</Text> : null}
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.locationRow}>
          <Ionicons name="location-sharp" size={26} color="#C62828" />
          <Text style={styles.locationText}>{job.location}</Text>
        </View>

        <Text style={styles.sectionTitle}>Đặc điểm công việc</Text>
        <View style={styles.tagWrap}>
          {job.tags.map((t: string) => (
            <TouchableOpacity
              key={t}
              onPress={() => setSelectedTag(selectedTag === t ? null : t)}
              style={[styles.tag, selectedTag === t && styles.tagSelected]}
            >
              <Text style={styles.tagText}>{t}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Thẻ tiền thưởng khi hoàn thành */}
        {status === 'done' && !isOwner && (
          <View style={styles.earnedCard}>
            <Ionicons name="wallet" size={26} color={COLORS.green} />
            <View style={{ marginLeft: 12 }}>
              <Text style={{ color: COLORS.greenText, fontWeight: '700' }}>
                +{formatMoney(pay - Math.round(pay * 0.1))} vnd
              </Text>
              <Text style={{ color: COLORS.gray, fontSize: 12 }}>Đã cộng vào ví của bạn</Text>
            </View>
          </View>
        )}
        {status === 'done' && isOwner && (
          <View style={styles.earnedCard}>
            <Ionicons name="checkmark-circle" size={26} color={COLORS.green} />
            <View style={{ marginLeft: 12 }}>
              <Text style={{ color: COLORS.greenText, fontWeight: '700' }}>
                Bạn đã giải ngân thù lao thành công
              </Text>
              <Text style={{ color: COLORS.gray, fontSize: 12 }}>
                Tổng chi trả: {formatMoney(pay + Math.round(pay * 0.1))} vnd
              </Text>
            </View>
          </View>
        )}

        {renderActions()}

        {status !== 'done' && (
          <Text style={styles.negotiateText}>Bạn cần trao đổi thêm về giá?</Text>
        )}

        {!isOwner && (
          <TouchableOpacity
            style={[styles.secondaryBtn, status === 'done' && { marginTop: 14 }]}
            onPress={() => {
              if (isDbJob && job.user_id) {
                router.push({
                  pathname: '/chat/chatdetail',
                  params: {
                    otherId: String(job.user_id),
                    otherName: String(job.poster || 'Người đăng'),
                    jobId: String(job.id),
                  },
                } as never);
              } else {
                openChat();
              }
            }}
            activeOpacity={0.8}
          >
            <Text style={styles.secondaryBtnText}>Chat với người đăng</Text>
          </TouchableOpacity>
        )}

        {status === 'done' && (() => {
          const meId = Number(getCurrentUser()?.id || 0);
          const myFb = jobFeedbacks.find((f) => Number(f.from_user_id) === meId);
          const otherFb = jobFeedbacks.find((f) => Number(f.from_user_id) !== meId);
          const renderFbCard = (title: string, fb: any) => {
            let imgs: string[] = [];
            if (fb?.images) {
              try {
                const parsed = typeof fb.images === 'string' ? JSON.parse(fb.images) : fb.images;
                if (Array.isArray(parsed)) imgs = parsed;
              } catch {}
            }
            return (
              <View style={styles.fbSection} key={title}>
                <Text style={styles.fbSectionTitle}>{title}</Text>
                {fb ? (
                  <View style={styles.fbCard}>
                    <View style={styles.fbHeaderRow}>
                      <Text style={styles.fbAuthor}>{fb.from_name || 'Người dùng'}</Text>
                      <View style={styles.fbStarsRow}>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Ionicons
                            key={n}
                            name={n <= Number(fb.rating) ? 'star' : 'star-outline'}
                            size={14}
                            color="#F59E0B"
                            style={{ marginLeft: 2 }}
                          />
                        ))}
                      </View>
                    </View>
                    {fb.comment ? <Text style={styles.fbCommentText}>{fb.comment}</Text> : null}
                    {imgs.length > 0 && (
                      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
                        {imgs.map((uri, idx) => (
                          <Image key={idx} source={{ uri }} style={styles.fbThumb} />
                        ))}
                      </ScrollView>
                    )}
                  </View>
                ) : (
                  <Text style={styles.fbEmptyText}>Chưa có đánh giá.</Text>
                )}
              </View>
            );
          };
          return (
            <View style={{ marginTop: 20 }}>
              {renderFbCard('Feedback của bạn', myFb)}
              {renderFbCard(isOwner ? 'Feedback từ tasker' : 'Feedback từ người đăng', otherFb)}
            </View>
          );
        })()}
      </ScrollView>

      {/* Toast thông báo */}
      {toast ? (
        <View pointerEvents="none" style={styles.toast}>
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      ) : null}

      {/* Sheet: xác nhận nhận việc */}
      <Sheet visible={sheet === 'accept'} onClose={() => setSheet(null)}>
        <Text style={styles.sheetTitle}>Xác nhận nhận việc</Text>
        <View style={styles.sheetInfo}>
          <Text style={styles.sheetInfoTitle}>{job.title}</Text>
          <Text style={styles.sheetInfoLine}>Thời gian: {job.time} · {job.date}</Text>
          <Text style={styles.sheetInfoLine}>Địa điểm: {job.location}</Text>
          <Text style={[styles.sheetInfoLine, { color: COLORS.green, fontWeight: '700' }]}>
            Thực nhận: {formatMoney(pay - Math.round(pay * 0.1))} vnd
          </Text>
        </View>
        <Text style={styles.sheetNote}>
          Sau khi nhận, bạn cần có mặt đúng giờ. Nếu không thể làm, hãy huỷ sớm để người đăng tìm bạn khác.
        </Text>
        <View style={styles.sheetBtnRow}>
          <TouchableOpacity style={[styles.sheetBtn, styles.sheetBtnGhost]} onPress={() => setSheet(null)}>
            <Text style={styles.sheetBtnGhostText}>Để sau</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.sheetBtn, styles.sheetBtnMain]} onPress={confirmAccept}>
            <Text style={styles.sheetBtnMainText}>Xác nhận nhận việc</Text>
          </TouchableOpacity>
        </View>
      </Sheet>

      {/* Sheet: huỷ nhận việc */}
      <Sheet visible={sheet === 'cancel'} onClose={() => setSheet(null)}>
        <Text style={styles.sheetTitle}>Huỷ nhận việc</Text>
        <Text style={styles.sheetNote}>Vui lòng chọn lý do:</Text>
        {CANCEL_REASONS.map((r) => (
          <TouchableOpacity key={r} style={styles.reasonRow} onPress={() => setCancelReason(r)}>
            <Ionicons
              name={cancelReason === r ? 'radio-button-on' : 'radio-button-off'}
              size={22}
              color={cancelReason === r ? COLORS.green : '#999'}
            />
            <Text style={styles.reasonText}>{r}</Text>
          </TouchableOpacity>
        ))}
        <View style={styles.sheetBtnRow}>
          <TouchableOpacity style={[styles.sheetBtn, styles.sheetBtnGhost]} onPress={() => setSheet(null)}>
            <Text style={styles.sheetBtnGhostText}>Giữ công việc</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.sheetBtn, styles.sheetBtnDanger]} onPress={confirmCancel}>
            <Text style={styles.sheetBtnMainText}>Huỷ nhận việc</Text>
          </TouchableOpacity>
        </View>
      </Sheet>

      {/* Sheet: xác nhận hoàn thành */}
      <Sheet visible={sheet === 'finish'} onClose={() => setSheet(null)}>
        <Text style={styles.sheetTitle}>Hoàn thành công việc?</Text>
        <Text style={styles.sheetNote}>
          Hãy chắc chắn bạn đã hoàn thành xong công việc. Số tiền thực nhận {formatMoney(pay - Math.round(pay * 0.1))} vnd sẽ được cộng vào ví.
        </Text>
        <View style={styles.sheetBtnRow}>
          <TouchableOpacity style={[styles.sheetBtn, styles.sheetBtnGhost]} onPress={() => setSheet(null)}>
            <Text style={styles.sheetBtnGhostText}>Chưa xong</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.sheetBtn, styles.sheetBtnMain]} onPress={confirmFinish}>
            <Text style={styles.sheetBtnMainText}>Đã hoàn thành</Text>
          </TouchableOpacity>
        </View>
      </Sheet>

      {/* Sheet: đánh giá */}
      <Sheet visible={sheet === 'rate'} onClose={() => setSheet(null)}>
        <Text style={styles.sheetTitle}>Đánh giá {job.poster}</Text>
        <View style={styles.starRow}>
          {[1, 2, 3, 4, 5].map((n) => (
            <TouchableOpacity key={n} onPress={() => setRating(n)}>
              <Ionicons
                name={n <= rating ? 'star' : 'star-outline'}
                size={38}
                color={COLORS.star}
                style={{ marginHorizontal: 4 }}
              />
            </TouchableOpacity>
          ))}
        </View>
        <View style={styles.sheetBtnRow}>
          <TouchableOpacity style={[styles.sheetBtn, styles.sheetBtnGhost]} onPress={() => setSheet(null)}>
            <Text style={styles.sheetBtnGhostText}>Để sau</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.sheetBtn, styles.sheetBtnMain]} onPress={submitRating}>
            <Text style={styles.sheetBtnMainText}>Gửi đánh giá</Text>
          </TouchableOpacity>
        </View>
      </Sheet>

      {/* Sheet: chat với người đăng */}
      <Sheet visible={sheet === 'chat'} onClose={() => setSheet(null)}>
        <View style={styles.chatHead}>
          <Avatar name={job.poster} size={34} />
          <Text style={[styles.sheetTitle, { marginLeft: 10, marginBottom: 0, flex: 1 }]}>
            {job.poster}
          </Text>
          <TouchableOpacity onPress={() => setSheet(null)}>
            <Ionicons name="close" size={26} color="#444" />
          </TouchableOpacity>
        </View>

        <ScrollView
          ref={chatScroll}
          style={styles.chatList}
          onContentSizeChange={() => chatScroll.current?.scrollToEnd({ animated: true })}
        >
          {messages.map((m) => (
            <View
              key={m.id}
              style={[styles.bubble, m.from === 'me' ? styles.bubbleMe : styles.bubbleThem]}
            >
              <Text style={{ color: '#222' }}>{m.text}</Text>
            </View>
          ))}
        </ScrollView>

        {/* Đề xuất giá nhanh */}
        {status !== 'done' && (
          <View style={styles.offerRow}>
            <Text style={styles.offerLabel}>Đề xuất giá:</Text>
            {[35000, 40000].map((p) => (
              <TouchableOpacity
                key={p}
                style={styles.offerChip}
                onPress={() => sendMessage(`Mình đề xuất thù lao ${formatMoney(p)} vnd được không bạn?`, p)}
              >
                <Text style={styles.offerChipText}>{formatMoney(p)}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <View style={styles.inputRow}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Nhập tin nhắn..."
            placeholderTextColor="#8e8e93"
            style={styles.input}
            returnKeyType="send"
            onSubmitEditing={() => sendMessage(draft)}
          />
          <TouchableOpacity style={styles.sendBtn} onPress={() => sendMessage(draft)}>
            <Ionicons name="send" size={18} color="#fff" />
          </TouchableOpacity>
        </View>
      </Sheet>
      {/* Modal Đánh giá (Feedback) */}
      <Modal visible={fbModal} transparent animationType="fade" onRequestClose={() => setFbModal(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 20 }}>
          <View style={{ backgroundColor: '#fff', borderRadius: 16, padding: 18 }}>
            <Text style={{ fontSize: 17, fontWeight: '700', color: '#111', marginBottom: 10 }}>
              Đánh giá công việc
            </Text>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
              {[1, 2, 3, 4, 5].map((s) => (
                <TouchableOpacity key={s} onPress={() => setFbStars(s)}>
                  <Ionicons name={s <= fbStars ? 'star' : 'star-outline'} size={30} color="#f59e0b" />
                </TouchableOpacity>
              ))}
            </View>
            <TextInput
              placeholder="Viết nhận xét của bạn..."
              value={fbComment}
              onChangeText={setFbComment}
              multiline
              style={{
                borderWidth: 1,
                borderColor: '#d1d5db',
                borderRadius: 10,
                padding: 10,
                minHeight: 80,
                textAlignVertical: 'top',
                marginBottom: 10,
              }}
            />
            <TouchableOpacity
              onPress={handlePickFbImage}
              style={{
                borderWidth: 1,
                borderColor: '#d1d5db',
                borderRadius: 10,
                paddingVertical: 9,
                alignItems: 'center',
                marginBottom: 10,
              }}
            >
              <Text style={{ fontWeight: '600', color: '#374151' }}>+ Thêm hình ảnh ({fbImages.length}/3)</Text>
            </TouchableOpacity>
            {fbImages.length > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                {fbImages.map((uri, i) => (
                  <Image key={i} source={{ uri }} style={{ width: 64, height: 64, borderRadius: 8, marginRight: 8 }} />
                ))}
              </ScrollView>
            )}
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity
                onPress={() => setFbModal(false)}
                style={{ flex: 1, paddingVertical: 11, borderRadius: 10, borderWidth: 1, borderColor: '#d1d5db', alignItems: 'center' }}
              >
                <Text style={{ fontWeight: '600', color: '#374151' }}>Để sau</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSubmitFeedback}
                style={{ flex: 1, paddingVertical: 11, borderRadius: 10, backgroundColor: '#000', alignItems: 'center' }}
              >
                <Text style={{ fontWeight: '700', color: '#fff' }}>Gửi đánh giá</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    height: 52,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line,
  },
  headerBtn: { width: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#222' },

  content: { padding: 18, paddingBottom: 40 },
  posterRow: { flexDirection: 'row', alignItems: 'center' },
  posterName: { fontSize: 16, fontWeight: '700', color: '#111', marginLeft: 12 },
  ratingText: { color: COLORS.star, fontSize: 12, fontWeight: '600' },
  postedAgo: { color: COLORS.gray, fontSize: 11, marginTop: 8 },
  jobTitle: { fontSize: 18, fontWeight: '800', marginTop: 16, color: '#111' },
  jobDesc: { fontSize: 15, lineHeight: 22, marginTop: 16, color: '#222' },
  urgentChip: {
    backgroundColor: COLORS.urgentBg,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    alignSelf: 'flex-start',
    marginTop: 22,
  },
  urgentText: { color: COLORS.urgentText, fontWeight: '800', fontSize: 14 },
  divider: { height: 1, backgroundColor: COLORS.line, marginVertical: 14 },
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  label: { fontSize: 15, fontWeight: '700', color: '#111', width: 160 },
  value: { fontSize: 15, fontWeight: '700', color: COLORS.green },
  locationRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  locationText: { fontSize: 14, fontWeight: '600', marginLeft: 10, color: '#222', flex: 1 },
  sectionTitle: { fontSize: 15, fontWeight: '700', marginTop: 18, marginBottom: 10, color: '#111' },
  tagWrap: { flexDirection: 'row', flexWrap: 'wrap' },
  tag: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CFCFCF',
    backgroundColor: '#F4F4F4',
    marginRight: 10,
    marginBottom: 8,
  },
  tagSelected: { borderColor: COLORS.blue, borderWidth: 2, backgroundColor: '#fff' },
  tagText: { fontSize: 13, color: '#222' },
  primaryBtn: {
    marginTop: 24,
    height: 54,
    borderRadius: 27,
    backgroundColor: COLORS.greenBtn,
    borderWidth: 1,
    borderColor: COLORS.greenBorder,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  primaryBtnDone: { backgroundColor: '#E8E8E8', borderColor: '#CFCFCF' },
  primaryBtnText: { fontSize: 16, fontWeight: '800', color: COLORS.greenText },
  negotiateText: { textAlign: 'center', fontSize: 12, marginTop: 22, color: '#111' },
  secondaryBtn: {
    marginTop: 14,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    borderColor: COLORS.greenBorder,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: { fontSize: 15, fontWeight: '700', color: COLORS.greenText },

  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    marginTop: 12,
  },
  statusDot: { width: 8, height: 8, borderRadius: 4, marginRight: 6 },
  statusText: { fontSize: 12, fontWeight: '700' },

  stepper: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: '#F7FBF2',
    borderWidth: 1,
    borderColor: '#E1F2CC',
  },
  stepItem: { flex: 1, alignItems: 'center' },
  stepCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#E2E2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleActive: { backgroundColor: COLORS.green },
  stepNum: { fontSize: 12, color: '#777', fontWeight: '700' },
  stepLabel: { fontSize: 11, color: COLORS.gray, marginTop: 4 },

  agreedText: { fontSize: 11, color: COLORS.gray, marginTop: 2 },
  earnedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
    padding: 14,
    borderRadius: 14,
    backgroundColor: '#EAFBD6',
    borderWidth: 1,
    borderColor: COLORS.greenBorder,
  },
  dangerBtn: {
    marginTop: 12,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    borderColor: '#F0A0A0',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  dangerBtnText: { fontSize: 15, fontWeight: '700', color: '#D40000' },

  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 28,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#D9D9D9',
    marginBottom: 14,
  },
  sheetTitle: { fontSize: 18, fontWeight: '800', color: '#111', marginBottom: 12 },
  sheetInfo: {
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: 14,
    padding: 14,
    backgroundColor: '#FAFAFA',
  },
  sheetInfoTitle: { fontSize: 15, fontWeight: '800', color: '#111', marginBottom: 6 },
  sheetInfoLine: { fontSize: 13, color: '#333', marginTop: 3 },
  sheetNote: { fontSize: 13, color: '#555', lineHeight: 19, marginTop: 10 },
  sheetBtnRow: { flexDirection: 'row', marginTop: 18 },
  sheetBtn: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 5,
  },
  sheetBtnGhost: { borderWidth: 1, borderColor: '#CFCFCF', backgroundColor: '#fff' },
  sheetBtnGhostText: { fontSize: 15, fontWeight: '700', color: '#444' },
  sheetBtnMain: { backgroundColor: COLORS.greenBtn, borderWidth: 1, borderColor: COLORS.greenBorder },
  sheetBtnMainText: { fontSize: 15, fontWeight: '800', color: COLORS.greenText },
  sheetBtnDanger: { backgroundColor: '#FFD6D6', borderWidth: 1, borderColor: '#F0A0A0' },
  reasonRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  reasonText: { marginLeft: 10, fontSize: 15, color: '#222' },
  starRow: { flexDirection: 'row', justifyContent: 'center', marginVertical: 8 },

  chatHead: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  chatList: { height: 220, marginBottom: 8 },
  bubble: { maxWidth: '80%', padding: 10, borderRadius: 14, marginBottom: 8 },
  bubbleMe: { alignSelf: 'flex-end', backgroundColor: COLORS.greenBtn },
  bubbleThem: { alignSelf: 'flex-start', backgroundColor: '#EFEFEF' },
  offerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  offerLabel: { fontSize: 12, color: COLORS.gray, marginRight: 8 },
  offerChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.greenBorder,
    backgroundColor: '#F4FFE8',
    marginRight: 8,
  },
  offerChipText: { fontSize: 12, fontWeight: '700', color: COLORS.greenText },
  inputRow: { flexDirection: 'row', alignItems: 'center' },
  input: {
    flex: 1,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#F2F2F2',
    paddingHorizontal: 16,
    marginRight: 8,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.green,
    alignItems: 'center',
    justifyContent: 'center',
  },

  toast: {
    position: 'absolute',
    bottom: 18,
    alignSelf: 'center',
    maxWidth: '88%',
    backgroundColor: 'rgba(30,30,30,0.92)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
  },
  toastText: { color: '#fff', fontSize: 13, fontWeight: '600', textAlign: 'center' },

  fbSection: { marginBottom: 14 },
  fbSectionTitle: { fontSize: 14, fontWeight: '700', color: '#111827', marginBottom: 8 },
  fbCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 12,
  },
  fbHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  fbAuthor: { fontSize: 13, fontWeight: '600', color: '#111827' },
  fbStarsRow: { flexDirection: 'row', alignItems: 'center' },
  fbCommentText: { fontSize: 13, color: '#374151', marginTop: 6, lineHeight: 18 },
  fbThumb: { width: 64, height: 64, borderRadius: 8, marginRight: 8 },
  fbEmptyText: { fontSize: 13, color: '#9CA3AF', fontStyle: 'italic' },
});
