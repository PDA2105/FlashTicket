import React, { useState } from 'react';
import { Outlet, NavLink, Link, useNavigate } from 'react-router-dom';
import {
  Ticket,
  LayoutDashboard,
  Calendar,
  DollarSign,
  ArrowLeft,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  ExternalLink,
} from 'lucide-react';
import { useAuthStore } from '../../auth/stores/authStore';

export const AdminLayout: React.FC = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    {
      to: '/admin/dashboard',
      label: 'Tổng quan KPI',
      icon: LayoutDashboard,
    },
    {
      to: '/admin/events',
      label: 'Quản lý Sự kiện & Vé',
      icon: Calendar,
    },
    {
      to: '/admin/finance',
      label: 'Báo cáo Doanh thu & Chiết khấu',
      icon: DollarSign,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F4F4F5] flex flex-col md:flex-row">
      {/* Mobile Top Header */}
      <div className="md:hidden bg-[#18181B] text-white px-4 py-3 flex items-center justify-between border-b border-[#27272A] sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#2DC275] flex items-center justify-center text-[#000000] font-black">
            <Ticket className="w-5 h-5" />
          </div>
          <span className="font-extrabold text-sm tracking-tight">FlashTicket Admin</span>
        </div>
        <button
          type="button"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="p-1.5 rounded-md text-white hover:bg-[#27272A] cursor-pointer"
        >
          {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Sidebar Navigation */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#18181B] text-white flex flex-col justify-between transition-transform duration-300 md:translate-x-0 md:static md:z-auto ${
          isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          {/* Logo & Portal Branding */}
          <div className="p-6 border-b border-[#27272A]">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-[#2DC275] flex items-center justify-center text-[#000000] font-black shadow-xs">
                <Ticket className="w-5 h-5" />
              </div>
              <div>
                <span className="font-extrabold text-base tracking-tight block leading-tight text-white">
                  FlashTicket
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#2DC275] flex items-center gap-1 mt-0.5">
                  <ShieldCheck className="w-3 h-3" /> Admin Portal
                </span>
              </div>
            </div>
          </div>

          {/* Nav Links */}
          <nav className="p-4 space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-bold transition-all ${
                      isActive
                        ? 'bg-[#2DC275] text-[#000000] shadow-xs'
                        : 'text-[#A1A1AA] hover:text-white hover:bg-[#27272A]'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* User Info & Quick Links at Sidebar Footer */}
        <div className="p-4 border-t border-[#27272A] space-y-3">
          <div className="p-2.5 rounded-lg bg-[#27272A] text-xs">
            <span className="text-[10px] uppercase font-bold text-[#71717A] block leading-none">
              Đăng nhập với tư cách
            </span>
            <p className="font-semibold text-white mt-1 truncate">{user?.name || 'Administrator'}</p>
            <p className="text-[11px] text-[#A1A1AA] truncate">{user?.email}</p>
          </div>

          <div className="space-y-1">
            <Link
              to="/"
              className="flex items-center justify-between px-3 py-2 rounded-md text-xs font-semibold text-[#A1A1AA] hover:text-white hover:bg-[#27272A] transition-colors"
            >
              <span className="flex items-center gap-2">
                <ArrowLeft className="w-3.5 h-3.5" />
                Về sàn FlashTicket
              </span>
              <ExternalLink className="w-3 h-3 text-[#71717A]" />
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-xs font-semibold text-[#F87171] hover:bg-[#27272A] transition-colors cursor-pointer text-left"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Đăng xuất Admin</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <div className="p-4 sm:p-6 lg:p-8 flex-1">
          <Outlet />
        </div>
      </main>

      {/* Overlay backdrop for mobile menu */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}
    </div>
  );
};

