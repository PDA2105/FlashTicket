import { useEffect, useRef, useState, useCallback } from 'react';
import * as signalR from '@microsoft/signalr';

export interface StockUpdatePayload {
  eventId: string;
  ticketTypeId: string;
  availableQuantity: number;
  timestamp: string;
}

interface UseTicketRealtimeOptions {
  eventId?: string;
  onStockUpdated?: (update: StockUpdatePayload) => void;
}

export const useTicketRealtime = ({ eventId, onStockUpdated }: UseTicketRealtimeOptions) => {
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const connectionRef = useRef<signalR.HubConnection | null>(null);
  const callbackRef = useRef(onStockUpdated);

  // Giữ callback luôn mới nhất mà không gây re-subscribe effect
  useEffect(() => {
    callbackRef.current = onStockUpdated;
  }, [onStockUpdated]);

  const leaveGroup = useCallback(async (connection: signalR.HubConnection, targetEventId: string) => {
    try {
      if (connection.state === signalR.HubConnectionState.Connected) {
        await connection.invoke('LeaveEventGroup', targetEventId);
      }
    } catch {
      // Bỏ qua lỗi khi ngắt kết nối
    }
  }, []);

  useEffect(() => {
    if (!eventId) return;

    // Lấy URL từ biến môi trường hoặc fallback về localhost backend
    const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5213';
    // Đảm bảo trỏ đúng Hub URL /hubs/tickets
    const hubUrl = `${apiBaseUrl.replace(/\/api\/?$/, '')}/hubs/tickets`;

    const connection = new signalR.HubConnectionBuilder()
      .withUrl(hubUrl, {
        skipNegotiation: false,
        transport: signalR.HttpTransportType.WebSockets | signalR.HttpTransportType.LongPolling,
      })
      .withAutomaticReconnect([0, 2000, 5000, 10000]) // Tự động reconnect khi rớt mạng
      .configureLogging(signalR.LogLevel.Warning)
      .build();

    connectionRef.current = connection;

    // Lắng nghe sự kiện StockUpdated từ Backend
    connection.on('StockUpdated', (data: StockUpdatePayload) => {
      if (callbackRef.current) {
        callbackRef.current(data);
      }
    });

    connection.onreconnecting(() => {
      setIsConnected(false);
    });

    connection.onreconnected(async () => {
      setIsConnected(true);
      // Tái gia nhập nhóm sự kiện sau khi kết nối lại thành công
      try {
        await connection.invoke('JoinEventGroup', eventId);
      } catch (err) {
        console.error('Không thể tái gia nhập nhóm sau reconnect:', err);
      }
    });

    connection.onclose(() => {
      setIsConnected(false);
    });

    let isCancelled = false;

    // Bắt đầu kết nối và tham gia group sự kiện
    const startConnection = async () => {
      try {
        await connection.start();
        if (!isCancelled) {
          setIsConnected(true);
          await connection.invoke('JoinEventGroup', eventId);
        }
      } catch (err) {
        if (!isCancelled) {
          console.warn('SignalR Hub connection failed (sẽ tự động retry hoặc fallback):', err);
          setIsConnected(false);
        }
      }
    };

    startConnection();

    // CLEANUP FUNCTION: Dọn dẹp connection khi rời trang (unmount)
    return () => {
      isCancelled = true;
      leaveGroup(connection, eventId).finally(() => {
        connection.stop().catch(() => {});
        setIsConnected(false);
      });
    };
  }, [eventId, leaveGroup]);

  return { isConnected };
};
