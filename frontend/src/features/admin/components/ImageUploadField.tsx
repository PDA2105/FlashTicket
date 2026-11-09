import React, { useRef, useState } from 'react';
import { UploadCloud, Image as ImageIcon, Trash2, Loader2, Link2, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../api/adminApi';
import { DEFAULT_EVENT_IMAGE } from '../../../utils/formatters';

interface ImageUploadFieldProps {
  value: string;
  onChange: (url: string) => void;
  disabled?: boolean;
}

export const ImageUploadField: React.FC<ImageUploadFieldProps> = ({
  value,
  onChange,
  disabled = false,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);

  const handleFileSelected = async (file: File) => {
    // 1. Kiểm tra định dạng ảnh
    if (!file.type.startsWith('image/')) {
      toast.error('Vui lòng chọn tập tin hình ảnh hợp lệ (.jpg, .png, .webp, .gif, .bmp, .svg)!');
      return;
    }

    // 2. Kiểm tra dung lượng (hỗ trợ tối đa 10MB, kích thước tùy ý)
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Dung lượng hình ảnh không được vượt quá 10MB!');
      return;
    }

    setIsUploading(true);
    const toastId = toast.loading('Đang tải ảnh lên máy chủ...');

    try {
      const result = await adminApi.uploadImage(file);
      onChange(result.url);
      toast.success('Đã tải ảnh lên thành công!', { id: toastId });
    } catch (err: any) {
      console.error('[Upload Error]:', err);
      const status = err?.response?.status;
      if (status === 404) {
        toast.error(
          'Chưa tìm thấy endpoint upload (404). Hãy khởi động lại Backend (dotnet run) để nạp controller mới!',
          { id: toastId, duration: 6000 }
        );
      } else if (status === 401 || status === 403) {
        toast.error('Phiên đăng nhập đã hết hạn hoặc bạn chưa có quyền tải ảnh.', { id: toastId });
      } else {
        toast.error('Tải ảnh lên thất bại. Vui lòng thử lại hoặc dán URL trực tiếp!', { id: toastId });
      }
      // Tự động mở ô nhập URL dự phòng để người dùng không bị gián đoạn
      setShowUrlInput(true);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled || isUploading) return;

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileSelected(e.dataTransfer.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!disabled && !isUploading) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const hasImage = Boolean(value && value.trim() && value !== DEFAULT_EVENT_IMAGE);

  return (
    <div className="space-y-2">
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            handleFileSelected(e.target.files[0]);
          }
        }}
        disabled={disabled || isUploading}
      />

      {/* Main Upload / Preview Area (Tự động co giãn theo mọi kích thước ảnh gốc) */}
      {hasImage ? (
        <div className="relative min-h-[200px] max-h-[380px] w-full rounded-xl overflow-hidden border border-[#E4E4E7] bg-[#18181B] group shadow-xs flex items-center justify-center p-2">
          <img
            src={value}
            alt="Poster sự kiện"
            className="max-h-[360px] w-auto max-w-full object-contain rounded-lg group-hover:scale-[1.01] transition-transform duration-300"
            onError={(e) => {
              (e.target as HTMLImageElement).src = DEFAULT_EVENT_IMAGE;
            }}
          />

          {/* Overlay Actions on Hover */}
          <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3 backdrop-blur-2xs">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={disabled || isUploading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white text-[#000000] text-xs font-bold rounded-lg shadow-md hover:bg-[#F4F4F5] transition-all cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#2DC275]" />
              <span>Đổi ảnh khác</span>
            </button>

            <button
              type="button"
              onClick={() => onChange('')}
              disabled={disabled || isUploading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#DC2626] text-white text-xs font-bold rounded-lg shadow-md hover:bg-[#B91C1C] transition-all cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Xóa ảnh</span>
            </button>
          </div>

          {/* Loading indicator when re-uploading */}
          {isUploading && (
            <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center gap-2 text-white">
              <Loader2 className="w-6 h-6 animate-spin text-[#2DC275]" />
              <span className="text-xs font-medium">Đang tải ảnh mới lên...</span>
            </div>
          )}
        </div>
      ) : (
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => !isUploading && !disabled && fileInputRef.current?.click()}
          className={`relative min-h-[170px] w-full rounded-xl border-2 border-dashed flex flex-col items-center justify-center p-6 transition-all duration-200 cursor-pointer ${
            isDragging
              ? 'border-[#2DC275] bg-[#EAFBF2]/50 scale-[0.99]'
              : 'border-[#D4D4D8] bg-[#FAFAFA] hover:border-[#2DC275] hover:bg-[#F4F4F5]'
          } ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
        >
          {isUploading ? (
            <div className="flex flex-col items-center gap-2">
              <Loader2 className="w-8 h-8 animate-spin text-[#2DC275]" />
              <span className="text-xs font-bold text-[#18181B]">Đang tải ảnh lên máy chủ...</span>
              <span className="text-[11px] text-[#71717A]">Vui lòng chờ trong giây lát</span>
            </div>
          ) : (
            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 rounded-full bg-[#EAFBF2] text-[#2DC275] flex items-center justify-center mb-3">
                <UploadCloud className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-[#18181B]">
                Nhấn để tải ảnh lên <span className="font-normal text-[#71717A]">hoặc kéo thả vào đây</span>
              </p>
              <p className="text-[11px] text-[#71717A] mt-1">
                Chấp nhận mọi kích thước & tỉ lệ ảnh (ngang, dọc, vuông... tối đa 10MB)
              </p>
            </div>
          )}
        </div>
      )}

      {/* Alternative URL Toggle */}
      <div className="flex items-center justify-between pt-1">
        <button
          type="button"
          onClick={() => setShowUrlInput(!showUrlInput)}
          className="text-[11px] font-semibold text-[#71717A] hover:text-[#2DC275] flex items-center gap-1 transition-colors cursor-pointer"
        >
          <Link2 className="w-3 h-3" />
          <span>{showUrlInput ? 'Ẩn nhập URL thủ công' : 'Hoặc dán URL ảnh trực tiếp'}</span>
        </button>

        {hasImage && (
          <span className="text-[10px] text-[#2DC275] font-semibold flex items-center gap-1">
            <ImageIcon className="w-3 h-3" /> Ảnh đã sẵn sàng
          </span>
        )}
      </div>

      {/* Manual URL Input */}
      {showUrlInput && (
        <div className="pt-1 animate-in fade-in duration-200">
          <input
            type="url"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="https://example.com/poster.jpg"
            className="w-full text-xs p-2.5 rounded-lg border border-[#E4E4E7] focus:outline-hidden focus:border-[#2DC275] focus:ring-1 focus:ring-[#2DC275]"
          />
        </div>
      )}
    </div>
  );
};
