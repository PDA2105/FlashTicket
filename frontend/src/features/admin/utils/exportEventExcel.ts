import * as XLSX from 'xlsx';
import type { EventTicketOperationsResponse, EventTicketItemOperation } from '../types/adminTicket.types';
import type { EventDetailDto } from '../../events/types/event.types';
import { formatEventDate, formatDateTime } from '../../../utils/formatters';

/**
 * Tạo dữ liệu ma trận mảng 2 chiều (AOA) cho Sheet "Quyết toán tài chính"
 */
const buildFinancialAoa = (eventDetail: EventDetailDto, commissionRate = 0.05): (string | number)[][] => {
  const commissionPercent = Math.round(commissionRate * 100);

  const aoa: (string | number)[][] = [
    ['BÁO CÁO ĐỐI SOÁT & QUYẾT TOÁN DOANH THU SỰ KIỆN'],
    ['Tên Sự Kiện:', eventDetail.title || ''],
    ['Địa Điểm Tổ Chức:', eventDetail.location || ''],
    ['Thời Gian Bắt Đầu:', formatEventDate(eventDetail.startTime)],
    ['Tỷ Lệ Chiết Khấu Sàn FlashTicket:', `${commissionPercent}%`],
    ['Ngày Xuất Báo Cáo:', formatDateTime(new Date())],
    [],
    ['I. BẢNG THỐNG KÊ CHI TIẾT THEO TỪNG HẠNG VÉ'],
    [
      'STT',
      'Tên Hạng Vé',
      'Đơn Giá (VNĐ)',
      'Tổng Vé Phát Hành',
      'Số Vé Đã Bán',
      'Số Vé Còn Lại',
      'Tỷ Lệ Bán (%)',
      'Doanh Thu Hạng Vé (VNĐ)',
    ],
  ];

  let totalIssued = 0;
  let totalSold = 0;
  let totalGrossRevenue = 0;

  (eventDetail.tickets || []).forEach((t, idx) => {
    const sold = Math.max(0, t.totalQuantity - t.availableQuantity);
    const tierRevenue = sold * t.price;
    const rate = t.totalQuantity > 0 ? Math.round((sold / t.totalQuantity) * 1000) / 10 : 0;

    totalIssued += t.totalQuantity;
    totalSold += sold;
    totalGrossRevenue += tierRevenue;

    aoa.push([
      idx + 1,
      t.ticketType,
      t.price,
      t.totalQuantity,
      sold,
      t.availableQuantity,
      `${rate}%`,
      tierRevenue,
    ]);
  });

  const totalRemaining = totalIssued - totalSold;
  const overallOccupancy = totalIssued > 0 ? Math.round((totalSold / totalIssued) * 1000) / 10 : 0;
  const platformFee = totalGrossRevenue * commissionRate;
  const netPayout = totalGrossRevenue - platformFee;

  // Dòng tổng cộng
  aoa.push([
    'TỔNG CỘNG',
    '--',
    '--',
    totalIssued,
    totalSold,
    totalRemaining,
    `${overallOccupancy}%`,
    totalGrossRevenue,
  ]);

  aoa.push([]);
  aoa.push(['II. BẢNG TỔNG HỢP QUYẾT TOÁN THANH TOÁN (PAYOUT)']);
  aoa.push(['Hạng Mục Quyết Toán', 'Giá Trị (VNĐ)', 'Ghi Chú']);
  aoa.push(['Tổng Doanh Thu Gộp (Gross Revenue)', totalGrossRevenue, 'Tổng tiền bán vé trên sàn FlashTicket']);
  aoa.push([`Phí Chiết Khấu Sàn FlashTicket (${commissionPercent}%)`, -platformFee, 'Hoa hồng nền tảng theo hợp đồng']);
  aoa.push(['SỐ TIỀN THỰC NHẬN CHI TRẢ BTC (Net Payout)', netPayout, 'Số tiền chuyển khoản đến tài khoản BTC']);

  return aoa;
};

/**
 * Tạo dữ liệu ma trận mảng 2 chiều (AOA) cho Sheet "Danh sách vé & Check-in"
 */
const buildTicketsAoa = (
  reportData: EventTicketOperationsResponse,
  ticketsList: EventTicketItemOperation[]
): (string | number)[][] => {
  const aoa: (string | number)[][] = [
    ['DANH SÁCH VÉ & CHECK-IN KHÁCH THAM DỰ'],
    ['Tên Sự Kiện:', reportData.eventTitle || ''],
    ['Địa Điểm:', reportData.location || ''],
    ['Thời Gian:', formatEventDate(reportData.startTime)],
    ['Tổng Số Vé Phát Hành:', reportData.totalCapacity],
    ['Tổng Số Vé Đã Bán (Đã thanh toán):', reportData.totalSold],
    ['Số Vé Đang Giữ Chỗ Chờ Thanh Toán:', reportData.totalPending || 0],
    ['Số Vé Đã Check-in:', `${reportData.totalCheckedIn} (${reportData.checkInRate}%)`],
    ['Ngày Xuất Báo Cáo:', formatDateTime(new Date())],
    [],
    [
      'STT',
      'Mã Vé (Ticket ID)',
      'Mã Đơn Hàng',
      'Hạng Vé',
      'Đơn Giá (VNĐ)',
      'Họ Tên Khách Hàng',
      'Email Khách Hàng',
      'Mã Token Check-in',
      'Trạng Thái Vé / Check-in',
      'Thời Gian Check-in',
      'Trạng Thái Bán Lại (Resale)',
      'Số Lần Chuyển Nhượng',
      'Ngày Giờ Mua Vé',
    ],
  ];

  ticketsList.forEach((t, idx) => {
    const isPending = t.orderStatus === 'Pending';
    let resaleStatusText = 'Bình thường';
    if (isPending) {
      resaleStatusText = '--';
    } else if (t.isListedForResale) {
      resaleStatusText = 'Đang đăng bán lại';
    } else if (t.resaleStatus === 'Sold') {
      resaleStatusText = 'Đã bán lại cho người khác';
    }

    const checkInStatusText = isPending
      ? 'Giữ chỗ chờ thanh toán'
      : t.isUsed
        ? 'Đã Check-in'
        : 'Hợp lệ (Chưa Check-in)';

    aoa.push([
      idx + 1,
      t.id,
      t.orderId,
      t.ticketTypeName,
      t.originalPrice,
      t.ownerName,
      t.ownerEmail,
      isPending || !t.qrCodeToken ? 'Chưa cấp (Chờ thanh toán)' : t.qrCodeToken,
      checkInStatusText,
      t.usedAt ? formatDateTime(t.usedAt) : '--',
      resaleStatusText,
      t.transferCount,
      t.createdAt ? formatDateTime(t.createdAt) : '--',
    ]);
  });

  return aoa;
};

/**
 * Thiết lập độ rộng cột cho Sheet Quyết toán
 */
const setFinancialColWidths = (ws: XLSX.WorkSheet) => {
  ws['!cols'] = [
    { wch: 8 },  // STT / Hạng mục
    { wch: 35 }, // Tên hạng vé / Giá trị
    { wch: 18 }, // Đơn giá / Ghi chú
    { wch: 20 }, // Tổng phát hành
    { wch: 16 }, // Đã bán
    { wch: 16 }, // Còn lại
    { wch: 16 }, // Tỷ lệ bán
    { wch: 25 }, // Doanh thu
  ];
};

/**
 * Thiết lập độ rộng cột cho Sheet Danh sách vé
 */
const setTicketsColWidths = (ws: XLSX.WorkSheet) => {
  ws['!cols'] = [
    { wch: 6 },  // STT
    { wch: 38 }, // Mã Vé
    { wch: 38 }, // Mã Đơn Hàng
    { wch: 22 }, // Hạng Vé
    { wch: 16 }, // Đơn Giá
    { wch: 25 }, // Tên Khách Hàng
    { wch: 30 }, // Email Khách Hàng
    { wch: 38 }, // Token QR
    { wch: 20 }, // Trạng Thái Check-in
    { wch: 22 }, // Thời Gian Check-in
    { wch: 26 }, // Trạng Thái Bán Lại
    { wch: 20 }, // Số Lần Chuyển Nhượng
    { wch: 22 }, // Ngày Giờ Mua
  ];
};

/**
 * XUẤT TRỌN BỘ SỔ SÁCH EXCEL (.xlsx) GỒM 2 SHEET:
 * - Sheet 1: Quyết toán tài chính
 * - Sheet 2: Danh sách vé & Check-in
 */
export const exportEventFullWorkbookXLSX = (
  eventDetail: EventDetailDto,
  reportData: EventTicketOperationsResponse,
  ticketsList: EventTicketItemOperation[],
  commissionRate = 0.05
) => {
  const safeTitle = (eventDetail.title || 'SuKien').replace(/[^a-zA-Z0-9\u00C0-\u1EF9]/g, '_');
  const dateStr = new Date().toISOString().slice(0, 10);
  const filename = `[SoSachExcel]_${safeTitle}_${dateStr}.xlsx`;

  const wb = XLSX.utils.book_new();

  // 1. Tạo Sheet Quyết Toán Tài Chính
  const finAoa = buildFinancialAoa(eventDetail, commissionRate);
  const finWs = XLSX.utils.aoa_to_sheet(finAoa);
  setFinancialColWidths(finWs);
  XLSX.utils.book_append_sheet(wb, finWs, 'Quyet Toan Tai Chinh');

  // 2. Tạo Sheet Danh Sách Vé & Check-in
  const tixAoa = buildTicketsAoa(reportData, ticketsList);
  const tixWs = XLSX.utils.aoa_to_sheet(tixAoa);
  setTicketsColWidths(tixWs);
  XLSX.utils.book_append_sheet(wb, tixWs, 'Danh Sach Ve & Check-in');

  // Ghi file Excel .xlsx tải về trình duyệt
  XLSX.writeFile(wb, filename);
};

/**
 * XUẤT FILE EXCEL (.xlsx) 1 SHEET: Danh sách Vé & Check-in
 */
export const exportEventTicketsXLSX = (
  reportData: EventTicketOperationsResponse,
  ticketsList: EventTicketItemOperation[]
) => {
  const safeTitle = (reportData.eventTitle || 'SuKien').replace(/[^a-zA-Z0-9\u00C0-\u1EF9]/g, '_');
  const dateStr = new Date().toISOString().slice(0, 10);
  const filename = `[DanhSachVe]_${safeTitle}_${dateStr}.xlsx`;

  const wb = XLSX.utils.book_new();
  const tixAoa = buildTicketsAoa(reportData, ticketsList);
  const tixWs = XLSX.utils.aoa_to_sheet(tixAoa);
  setTicketsColWidths(tixWs);
  XLSX.utils.book_append_sheet(wb, tixWs, 'Danh Sach Ve & Check-in');

  XLSX.writeFile(wb, filename);
};

/**
 * XUẤT FILE EXCEL (.xlsx) 1 SHEET: Báo Cáo Quyết Toán Tài Chính Sự Kiện
 */
export const exportEventFinancialXLSX = (
  eventDetail: EventDetailDto,
  commissionRate = 0.05
) => {
  const safeTitle = (eventDetail.title || 'SuKien').replace(/[^a-zA-Z0-9\u00C0-\u1EF9]/g, '_');
  const dateStr = new Date().toISOString().slice(0, 10);
  const filename = `[QuyetToan]_${safeTitle}_${dateStr}.xlsx`;

  const wb = XLSX.utils.book_new();
  const finAoa = buildFinancialAoa(eventDetail, commissionRate);
  const finWs = XLSX.utils.aoa_to_sheet(finAoa);
  setFinancialColWidths(finWs);
  XLSX.utils.book_append_sheet(wb, finWs, 'Quyet Toan Tai Chinh');

  XLSX.writeFile(wb, filename);
};
