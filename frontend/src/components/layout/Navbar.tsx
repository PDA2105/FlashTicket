import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Ticket, Search, LogIn, UserPlus, MapPin } from 'lucide-react';

export const Navbar: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      navigate(`/?searchTerm=${encodeURIComponent(searchTerm.trim())}`);
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-[#E4E4E7] shadow-none">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 shrink-0 group">
          <div className="w-9 h-9 rounded-md bg-[#2DC275] flex items-center justify-center text-black font-bold">
            <Ticket className="w-5 h-5" />
          </div>
          <div className="flex items-center">
            <span className="text-xl font-extrabold tracking-tight text-[#000000]">
              Flash<span className="text-[#2DC275]">Ticket</span>
            </span>
          </div>
        </Link>

        {/* Thanh tìm kiếm trung tâm (Search Box) */}
        <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-md mx-4">
          <div className="relative w-full">
            <Search className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm kiếm sự kiện, nghệ sĩ, địa điểm..."
              className="w-full pl-9 pr-4 py-2 bg-[#F4F4F5] border border-transparent rounded-md text-sm text-[#18181B] placeholder-[#71717A] focus:outline-none focus:bg-white focus:border-[#2DC275] transition-all"
            />
          </div>
        </form>

        {/* Địa điểm & Navigation */}
        <div className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#71717A]">
          <div className="flex items-center gap-1.5 hover:text-[#18181B] cursor-pointer transition-colors">
            <MapPin className="w-4 h-4 text-[#2DC275]" />
            <span>TP. Hồ Chí Minh</span>
          </div>
          <Link to="/" className="hover:text-[#18181B] transition-colors">
            Khám phá sự kiện
          </Link>
        </div>

        {/* Authentication Actions */}
        <div className="flex items-center gap-2.5 shrink-0">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold text-[#18181B] hover:text-[#000000] hover:bg-[#F4F4F5] rounded-md transition-colors"
          >
            <LogIn className="w-4 h-4 text-[#71717A]" />
            <span>Đăng nhập</span>
          </Link>
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-bold text-[#000000] bg-[#2DC275] hover:bg-[#26AD67] rounded-md transition-all active:scale-[0.98]"
          >
            <UserPlus className="w-4 h-4" />
            <span>Đăng ký</span>
          </Link>
        </div>
      </div>
    </header>
  );
};
