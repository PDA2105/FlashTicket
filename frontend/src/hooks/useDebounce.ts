import { useState, useEffect } from 'react';

/**
 * Trì hoãn việc cập nhật giá trị đầu ra cho tới khi người dùng ngừng thay đổi trong delay (ms).
 * @param value Giá trị thay đổi liên tục (như input gõ phím)
 * @param delay Thời gian chờ tính bằng mili-giây (mặc định 400ms)
 */
export function useDebounce<T>(value: T, delay = 400): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

