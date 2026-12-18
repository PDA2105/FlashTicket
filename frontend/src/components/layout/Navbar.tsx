import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Ticket, Search, LogIn, UserPlus, User, LogOut, Shield } from 'lucide-react';
import { useAuthStore } from '../../features/auth/stores/authStore';

export const Navbar: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();

  const { user, isAuthenticated, role, logout } = useAuthStore();
  const isAdmin = isAuthenticated && Boolean(user) && role === 'Admin';

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      navigate(`/?searchTerm=${encodeURIComponent(searchTerm.trim())}`);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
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

        {/* Thanh tìm kiếm trung tâm */}
        <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-md mx-2">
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
        <div className="hidden lg:flex items-center gap-5 xl:gap-6 text-sm font-medium text-[#71717A] shrink-0">
          <Link to="/" className="hover:text-[#18181B] transition-colors">
            Khám phá sự kiện
          </Link>
          <Link to="/resale-tickets" className="hover:text-[#18181B] transition-colors">
            Vé bán lại
          </Link>
          {isAuthenticated && (
            <>
              <Link to="/my-tickets" className="hover:text-[#18181B] transition-colors">
                Vé của tôi
              </Link>
              <Link to="/my-orders" className="hover:text-[#18181B] transition-colors">
                Đơn hàng
              </Link>
            </>
          )}
          {isAdmin && (
            <Link to="/admin" className="hover:text-[#18181B] transition-colors">
              Quản trị
            </Link>
          )}
        </div>

        {/* Authentication Actions */}
        <div className="flex items-center gap-3 shrink-0">
          {isAuthenticated && user ? (
            <div className="flex items-center gap-3">
              {isAdmin && (
                <Link
                  to="/admin"
                  className="lg:hidden text-sm font-medium text-[#71717A] hover:text-[#18181B] transition-colors"
                >
                  Quản trị
                </Link>
              )}

              <div className="flex items-center gap-2 px-3 py-1.5 bg-[#F4F4F5] rounded-md">
                <div className="w-7 h-7 rounded-full bg-[#2DC275] text-black font-bold flex items-center justify-center text-xs">
                  {user.name ? user.name.charAt(0).toUpperCase() : <User className="w-4 h-4" />}
                </div>
                <div className="flex flex-col text-left">
                  <span className="text-xs font-bold text-[#18181B] leading-none line-clamp-1 max-w-[120px]">
                    {user.name}
                  </span>
                  <span className="text-[10px] text-[#71717A] flex items-center gap-0.5 mt-0.5">
                    {role === 'Admin' ? (
                      <span className="text-[#DC2626] font-bold flex items-center gap-0.5">
                        <Shield className="w-3 h-3" /> Admin
                      </span>
                    ) : (
                      'Customer'
                    )}
                  </span>
                </div>
              </div>

              <button
                onClick={handleLogout}
                title="Đăng xuất"
                className="p-2 text-[#71717A] hover:text-[#DC2626] hover:bg-[#FEE2E2] rounded-md transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <>
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold text-[#18181B] hover:text-[#000000] hover:bg-[#F4F4F5] rounded-md transition-colors"
              >
                <LogIn className="w-4 h-4 text-[#71717A]" />
                <span>Đăng nhập</span>
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-bold text-[#000000] bg-[#2DC275] hover:bg-[#26AD67] rounded-md transition-all active:scale-[0.98]"
              >
                <UserPlus className="w-4 h-4" />
                <span>Đăng ký</span>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
