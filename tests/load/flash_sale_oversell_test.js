/**
 * FlashTicket High-Concurrency Load Test (k6)
 * Mục tiêu (Mục 2.1):
 *   - Giả lập 500 - 1.000 Virtual Users (VUs) đồng thời bắn request tranh mua đúng 10 chiếc vé cuối cùng.
 *   - Đo đạc độ trễ P95 / P99 của luồng Checkout (Redis Distributed Lock + SQL Server Pessimistic Lock).
 *   - Chứng minh tỷ lệ bán lố (Overselling Rate) bằng đúng 0% (số đơn thành công <= 10 và tồn kho cuối >= 0).
 *
 * Cách chạy:
 *   k6 run -e BASE_URL=http://localhost:5213 \
 *          -e ADMIN_EMAIL=admin@flashticket.com \
 *          -e ADMIN_PASSWORD=ChangeMe@Admin123! \
 *          -e VUS=500 \
 *          tests/load/flash_sale_oversell_test.js
 */

import http from 'k6/http';
import { check } from 'k6';
import { Counter, Trend } from 'k6/metrics';

const TARGET_VUS = Number(__ENV.VUS || 500);
const INITIAL_STOCK = Number(__ENV.INITIAL_STOCK || 10);
const BASE_URL = (__ENV.BASE_URL || 'http://localhost:5213').replace(/\/$/, '');

const successfulOrders = new Counter('flashticket_successful_orders');
const rejectedSoldOutOrLocked = new Counter('flashticket_rejected_orders');
const unexpectedServerErrors = new Counter('flashticket_unexpected_5xx');
const checkoutLatency = new Trend('flashticket_checkout_duration_ms', true);

export const options = {
  scenarios: {
    flash_sale_spike: {
      executor: 'per-vu-iterations',
      vus: TARGET_VUS,
      iterations: 1,
      maxDuration: '2m',
    },
  },
  thresholds: {
    // Tuyệt đối không được phép bán vượt quá số lượng vé mở bán (INITIAL_STOCK = 10)
    flashticket_successful_orders: [`count<=${INITIAL_STOCK}`],
    // Không có lỗi 500 Internal Server Error dưới áp lực tranh chấp khóa cao
    flashticket_unexpected_5xx: ['count==0'],
    // Theo dõi ngưỡng độ trễ P95 và P99 dưới tải đồng thời lớn
    flashticket_checkout_duration_ms: ['p(95)<3500', 'p(99)<5000'],
  },
};

export function setup() {
  const jsonHeaders = { headers: { 'Content-Type': 'application/json' } };

  // 1. Tạo tài khoản Customer dùng cho kịch bản mua tranh vé
  const buyerEmail = __ENV.BUYER_EMAIL || `k6.buyer.${Date.now()}@flashticket.online`;
  const buyerPassword = __ENV.BUYER_PASSWORD || 'LoadTest@2026!';

  http.post(
    `${BASE_URL}/api/auth/register`,
    JSON.stringify({
      name: 'k6 FlashSale Buyer',
      email: buyerEmail,
      password: buyerPassword,
    }),
    jsonHeaders
  );

  const buyerLoginRes = http.post(
    `${BASE_URL}/api/auth/login`,
    JSON.stringify({ email: buyerEmail, password: buyerPassword }),
    jsonHeaders
  );

  if (buyerLoginRes.status !== 200) {
    throw new Error(`Không thể đăng nhập tài khoản Buyer k6 (HTTP ${buyerLoginRes.status}): ${buyerLoginRes.body}`);
  }
  const buyerToken = buyerLoginRes.json('token');

  // 2. Nếu truyền sẵn EVENT_ID và TICKET_TYPE_ID thì dùng luôn; ngược lại dùng Admin tạo sự kiện 10 vé mới
  if (__ENV.EVENT_ID && __ENV.TICKET_TYPE_ID) {
    return {
      buyerToken,
      eventId: __ENV.EVENT_ID,
      ticketTypeId: __ENV.TICKET_TYPE_ID,
      initialStock: INITIAL_STOCK,
    };
  }

  const adminEmail = __ENV.ADMIN_EMAIL || 'admin@flashticket.com';
  const adminPassword = __ENV.ADMIN_PASSWORD || 'ChangeMe@Admin123!';

  const adminLoginRes = http.post(
    `${BASE_URL}/api/auth/login`,
    JSON.stringify({ email: adminEmail, password: adminPassword }),
    jsonHeaders
  );

  if (adminLoginRes.status !== 200) {
    throw new Error(
      `Cần truyền EVENT_ID/TICKET_TYPE_ID hoặc tài khoản Admin hợp lệ để khởi tạo sự kiện 10 vé (HTTP ${adminLoginRes.status}).`
    );
  }

  const adminToken = adminLoginRes.json('token');
  const startDate = new Date(Date.now() + 14 * 24 * 3600 * 1000).toISOString();
  const endDate = new Date(Date.now() + 14 * 24 * 3600 * 1000 + 3 * 3600 * 1000).toISOString();

  const createEventRes = http.post(
    `${BASE_URL}/api/events`,
    JSON.stringify({
      title: `[k6 Load Test] Flash Sale ${INITIAL_STOCK} Vé Cuối Cùng`,
      description: 'Sự kiện kiểm thử chịu tải chống bán lố vé (Zero Overselling Verification).',
      location: 'SVĐ Quốc Gia Mỹ Đình, Hà Nội',
      startTime: startDate,
      endTime: endDate,
      tickets: [
        {
          ticketType: 'Flash Sale Limited',
          price: 500000,
          totalQuantity: INITIAL_STOCK,
        },
      ],
    }),
    {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
    }
  );

  if (createEventRes.status !== 201) {
    throw new Error(`Không thể tạo sự kiện test (HTTP ${createEventRes.status}): ${createEventRes.body}`);
  }

  const createdEvent = createEventRes.json('data');
  const ticketTypeId = createdEvent.tickets[0].id;

  return {
    buyerToken,
    eventId: createdEvent.id,
    ticketTypeId,
    initialStock: INITIAL_STOCK,
  };
}

export default function (data) {
  const payload = JSON.stringify({
    items: [
      {
        ticketTypeId: data.ticketTypeId,
        quantity: 1,
      },
    ],
  });

  const res = http.post(`${BASE_URL}/api/orders/checkout`, payload, {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${data.buyerToken}`,
    },
    timeout: '15s',
  });

  checkoutLatency.add(res.timings.duration);

  if (res.status === 201) {
    successfulOrders.add(1);
  } else if (res.status === 400 || res.status === 409 || res.status === 429) {
    rejectedSoldOutOrLocked.add(1);
  } else if (res.status >= 500) {
    unexpectedServerErrors.add(1);
  }

  check(res, {
    'status hợp lệ (201 Created hoặc 400/429 từ chối an toàn)': (r) =>
      r.status === 201 || r.status === 400 || r.status === 429,
  });
}

export function teardown(data) {
  const eventRes = http.get(`${BASE_URL}/api/events/${data.eventId}`);
  if (eventRes.status !== 200) {
    console.warn(`Không đọc được trạng thái sự kiện lúc kết thúc (HTTP ${eventRes.status}).`);
    return;
  }

  const eventBody = eventRes.json();
  const tickets = eventBody.tickets || (eventBody.data && eventBody.data.tickets) || [];
  const targetTicket = tickets.find((t) => t.id === data.ticketTypeId);

  if (targetTicket) {
    console.log(
      `[KẾT QUẢ ĐỐI SOÁT TỒN KHO] Tổng mở bán: ${targetTicket.totalQuantity} | Tồn kho còn lại: ${targetTicket.availableQuantity}`
    );
    check(targetTicket, {
      'Chứng minh 0% bán lố (AvailableQuantity >= 0)': (t) => t.availableQuantity >= 0,
    });
  }
}
