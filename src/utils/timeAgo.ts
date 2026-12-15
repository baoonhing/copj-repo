/**
 * Formats a timestamp into a relative Vietnamese time-ago string
 * (e.g. "Vừa đăng tải", "5 phút trước", "1 giờ trước").
 */
export function formatTimeAgo(rawDate?: string | Date | null): string {
  if (!rawDate) return "Vừa đăng tải";
  const date = rawDate instanceof Date ? rawDate : new Date(rawDate);
  if (isNaN(date.getTime())) return "Vừa đăng tải";

  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 60) return "Vừa đăng tải";

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes} phút trước`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} giờ trước`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays} ngày trước`;

  return date.toLocaleDateString("vi-VN");
}
