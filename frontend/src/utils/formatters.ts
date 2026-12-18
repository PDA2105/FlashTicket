/**
 * Tiện ích định dạng tiền tệ, thời gian và xử lý ảnh sự kiện chuẩn Việt Nam
 * Tôn trọng nguyên tắc DRY từ Master Rulebook
 */

export const DEFAULT_EVENT_IMAGE =
  'https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?auto=format&fit=crop&w=1200&q=85';

/**
 * Phân tích chuỗi ngày ISO an toàn, đảm bảo nếu chuỗi từ server thiếu hậu tố 'Z'
 * thì vẫn luôn được trình duyệt hiểu đúng là múi giờ UTC thay vì Local Time.
 */
export const parseUtcDate = (dateInput?: string | Date): Date => {
  if (!dateInput) return new Date();
  if (dateInput instanceof Date) return dateInput;
  let str = dateInput.trim();
  if (str.includes('T') && !str.endsWith('Z') && !/[+-]\d{2}(:\d{2})?$/.test(str)) {
    str += 'Z';
  }
  const date = new Date(str);
  return isNaN(date.getTime()) ? new Date() : date;
};

/**
 * Phân tích giá trị từ ô <input type="datetime-local" /> ("YYYY-MM-DDTHH:mm")
 * chính xác theo giờ địa phương của người dùng, không phụ thuộc quirk parse chuỗi của trình duyệt.
 */
export const parseDatetimeLocalInput = (localValue: string): Date | null => {
  if (!localValue || !localValue.includes('T')) return null;
  const [datePart, timePart] = localValue.trim().split('T');
  const [year, month, day] = datePart.split('-').map(Number);
  const [hour = 0, minute = 0, second = 0] = timePart.split(':').map(Number);

  if ([year, month, day, hour, minute].some((n) => Number.isNaN(n))) {
    return null;
  }

  const d = new Date(year, month - 1, day, hour, minute, Number.isNaN(second) ? 0 : second, 0);
  return isNaN(d.getTime()) ? null : d;
};

/**
 * Chuyển giá trị từ <input type="datetime-local" /> sang chuỗi ISO-8601 UTC ('...Z') để gửi lên Backend.
 */
export const datetimeLocalToUtcIso = (localValue: string): string => {
  const parsed = parseDatetimeLocalInput(localValue);
  if (parsed) {
    return parsed.toISOString();
  }
  return new Date(localValue).toISOString();
};

/**
 * Chuyển chuỗi thời gian UTC từ Backend sang định dạng "YYYY-MM-DDTHH:mm" theo giờ địa phương
 * để hiển thị chính xác trong <input type="datetime-local" /> mà không bị lùi múi giờ.
 */
export const toDatetimeLocalInput = (dateInput?: string | Date): string => {
  if (!dateInput) return '';
  try {
    const d = parseUtcDate(dateInput);
    if (isNaN(d.getTime())) return '';
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return '';
  }
};

/**
 * Định dạng đối tượng Date sang chuỗi "YYYY-MM-DD" theo ngày địa phương (tránh bị lùi ngày do .toISOString() ở khung 00:00-06:59 UTC+7).
 */
export const toLocalDateInputValue = (date: Date = new Date()): string => {
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

/**
 * Định dạng số tiền sang chuẩn Việt Nam Đồng (VND)
 * Ví dụ: 150000 -> "150.000 ₫"
 */
export const formatCurrency = (amount?: number | null): string => {
  if (typeof amount !== 'number' || isNaN(amount)) {
    return '0 ₫';
  }
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(amount);
};

/**
 * Định dạng ngày giờ chi tiết
 * Ví dụ: "19:30, 25/12/2026"
 */
export const formatDateTime = (dateString?: string | Date): string => {
  if (!dateString) return '--';
  try {
    const date = parseUtcDate(dateString);
    return new Intl.DateTimeFormat('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(date);
  } catch {
    return typeof dateString === 'string' ? dateString : '--';
  }
};

/**
 * Định dạng ngày giờ cho sự kiện kèm thứ
 * Ví dụ: "Th 7, 25/12/2026 - 19:30"
 */
export const formatEventDate = (dateString?: string | Date): string => {
  if (!dateString) return '--';
  try {
    const date = parseUtcDate(dateString);
    return new Intl.DateTimeFormat('vi-VN', {
      weekday: 'short',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return typeof dateString === 'string' ? dateString : '--';
  }
};

/**
 * Bóc tách đường dẫn ảnh được nhúng trong mô tả sự kiện (nếu có)
 */
export const extractEventImage = (description?: string, fallback = DEFAULT_EVENT_IMAGE): string => {
  if (!description) return fallback;
  const match = description.match(/\[IMAGE:(.*?)\]/);
  if (match && match[1] && match[1].trim()) {
    return match[1].trim();
  }
  return fallback;
};

/**
 * Bóc tách mã danh mục được nhúng trong mô tả sự kiện (nếu có)
 */
export const extractEventCategory = (description?: string): string => {
  if (!description) return 'music';
  const match = description.match(/\[CATEGORY:(.*?)\]/i);
  if (match && match[1] && match[1].trim()) {
    return match[1].trim().toLowerCase();
  }
  return 'music';
};

/**
 * Trả về nội dung mô tả thuần túy sau khi đã loại bỏ các thẻ metadata [IMAGE:...], [CATEGORY:...], [STATUS:...]
 */
export const getCleanDescription = (description?: string): string => {
  if (!description) return '';
  return description
    .replace(/\[CATEGORY:.*?\]\n?/gi, '')
    .replace(/\[IMAGE:.*?\]\n?/gi, '')
    .replace(/\[STATUS:.*?\]\n?/gi, '')
    .trim();
};

/**
 * Nhúng URL ảnh và danh mục vào đầu mô tả sự kiện để lưu trữ an toàn trong DB
 */
export const embedEventMetadata = (
  imageUrl: string,
  category: string,
  description: string
): string => {
  const clean = getCleanDescription(description);
  const tags: string[] = [];
  if (category && category.trim()) {
    tags.push(`[CATEGORY:${category.trim().toLowerCase()}]`);
  }
  if (imageUrl && imageUrl.trim()) {
    tags.push(`[IMAGE:${imageUrl.trim()}]`);
  }
  if (tags.length === 0) return clean;
  return `${tags.join('\n')}\n${clean}`;
};

/**
 * Nhúng URL ảnh vào đầu mô tả sự kiện để lưu trữ an toàn trong DB
 */
export const embedEventImage = (imageUrl: string, description: string): string => {
  return embedEventMetadata(imageUrl, '', description);
};

export type EventLifecycleStatus = 'UPCOMING' | 'HAPPENING' | 'ENDED';

export interface EventStatusInfo {
  status: EventLifecycleStatus;
  label: string;
  badgeClass: string;
  dotClass: string;
}

export type EventCategoryKey = 'all' | 'music' | 'sports' | 'theater' | 'workshop';

export interface CategoryOption {
  key: EventCategoryKey;
  label: string;
}

export const EVENT_CATEGORIES: readonly CategoryOption[] = [
  { key: 'all', label: 'Tất cả' },
  { key: 'music', label: 'Âm nhạc' },
  { key: 'sports', label: 'Thể thao' },
  { key: 'theater', label: 'Sân khấu và nghệ thuật' },
  { key: 'workshop', label: 'Hội thảo và workshop' },
] as const;

export type EventSaleStatus = 'ON_SALE' | 'COMING_SOON' | 'SOLD_OUT' | 'ENDED';

export interface EventSaleStatusInfo {
  status: EventSaleStatus;
  label: string;
  badgeClass: string;
  dotClass: string;
}

/**
 * Xác định trạng thái bán vé của sự kiện: "Đang bán", "Sắp mở bán", "Hết vé", "Đã kết thúc"
 */
export const getEventSaleStatus = (event: {
  startTime?: string | Date;
  endTime?: string | Date;
  description?: string;
  title?: string;
  totalAvailableTickets?: number;
  totalTickets?: number;
}): EventSaleStatusInfo => {
  const now = new Date();
  const endTime = event.endTime
    ? parseUtcDate(event.endTime)
    : event.startTime
    ? parseUtcDate(event.startTime)
    : null;

  // 1. Sự kiện đã kết thúc
  if (endTime && now > endTime) {
    return {
      status: 'ENDED',
      label: 'Đã kết thúc',
      badgeClass: 'bg-[#F4F4F5] text-[#71717A] border border-[#E4E4E7]',
      dotClass: 'bg-[#A1A1AA]',
    };
  }

  // 2. Kiểm tra nếu vé khả dụng đã hết (khi tổng vé > 0 và available <= 0)
  if (
    typeof event.totalAvailableTickets === 'number' &&
    event.totalAvailableTickets <= 0 &&
    typeof event.totalTickets === 'number' &&
    event.totalTickets > 0
  ) {
    return {
      status: 'SOLD_OUT',
      label: 'Hết vé',
      badgeClass: 'bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]',
      dotClass: 'bg-[#DC2626]',
    };
  }

  // 3. Kiểm tra nếu sự kiện gắn cờ "Sắp mở bán"
  const descLower = (event.description || '').toLowerCase();
  const titleLower = (event.title || '').toLowerCase();
  const isExplicitComingSoon =
    descLower.includes('[status:coming_soon]') ||
    descLower.includes('sắp mở bán') ||
    titleLower.includes('sắp mở bán');

  if (isExplicitComingSoon) {
    return {
      status: 'COMING_SOON',
      label: 'Sắp mở bán',
      badgeClass: 'bg-[#FFFBEB] text-[#D97706] border border-[#FDE68A]',
      dotClass: 'bg-[#D97706]',
    };
  }

  // 4. Mặc định: Đang mở bán vé
  return {
    status: 'ON_SALE',
    label: 'Đang bán',
    badgeClass: 'bg-[#EAFBF2] text-[#2DC275] border border-[#BBF7D0]',
    dotClass: 'bg-[#2DC275] animate-pulse',
  };
};

/**
 * Xác định trạng thái vòng đời của sự kiện dựa trên StartTime và EndTime so với thời điểm hiện tại
 */
export const getEventStatus = (
  startTime?: string | Date,
  endTime?: string | Date
): EventStatusInfo => {
  if (!startTime) {
    return {
      status: 'UPCOMING',
      label: 'Sắp diễn ra',
      badgeClass: 'bg-[#EAFBF2] text-[#2DC275] border border-[#BBF7D0]',
      dotClass: 'bg-[#2DC275]',
    };
  }

  const now = new Date();
  const start = parseUtcDate(startTime);
  const end = endTime ? parseUtcDate(endTime) : new Date(start.getTime() + 4 * 60 * 60 * 1000);

  if (now > end) {
    return {
      status: 'ENDED',
      label: 'Đã kết thúc',
      badgeClass: 'bg-[#F4F4F5] text-[#71717A] border border-[#E4E4E7]',
      dotClass: 'bg-[#A1A1AA]',
    };
  }

  if (now >= start && now <= end) {
    return {
      status: 'HAPPENING',
      label: 'Đang diễn ra',
      badgeClass: 'bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]',
      dotClass: 'bg-[#DC2626] animate-pulse',
    };
  }

  return {
    status: 'UPCOMING',
    label: 'Sắp diễn ra',
    badgeClass: 'bg-[#EAFBF2] text-[#2DC275] border border-[#BBF7D0]',
    dotClass: 'bg-[#2DC275]',
  };
};
