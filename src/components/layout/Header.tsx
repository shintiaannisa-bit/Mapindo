import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  HelpCircle,
  Info,
  LogOut,
  Menu,
  Phone,
  ShieldCheck,
  Wrench,
  X,
} from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { useAppStore } from '../../store/useAppStore';

interface HeaderProps {
  title?: string;
  showBack?: boolean;
}

export const Header: React.FC<HeaderProps> = ({ title, showBack = false }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const notifications = useAppStore((s) => s.notifications);
  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate('/login');
  };

  return (
    <>
      <header className="sticky top-0 z-30 bg-navy-gradient text-white shadow-md">
        <div className="flex items-center justify-between px-4 h-16">
          <div className="flex items-center gap-2.5 min-w-0">
            {showBack ? (
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="w-10 h-10 -ml-2 rounded-xl flex items-center justify-center hover:bg-white/10 transition"
                aria-label="Go back"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                className="w-10 h-10 -ml-2 rounded-xl flex items-center justify-center hover:bg-white/10 transition"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>
            )}

            <Link
              to={user?.role === 'admin' ? '/admin' : '/'}
              className="flex items-center gap-2.5 truncate"
            >
              <img
                src="/assets/logo.jpg"
                alt="Mapindo"
                className="w-9 h-9 rounded-full object-cover border border-accent/80 shrink-0"
              />
              <div className="truncate">
                <p className="font-display text-lg font-bold leading-none tracking-wide uppercase truncate">
                  {title || 'MAPINDO'}
                </p>
                <p className="text-[10px] text-white/75 tracking-wider uppercase">
                  Auto Repair
                </p>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-1">
            {user?.role === 'customer' && (
              <Link
                to="/notifications"
                className="relative w-10 h-10 rounded-xl flex items-center justify-center hover:bg-white/10 transition"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-accent text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </Link>
            )}
            {user?.role === 'admin' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-accent text-[11px] font-bold uppercase tracking-wide">
                <ShieldCheck className="w-3.5 h-3.5" />
                Admin
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Slide-out Navigation Drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-primary-dark/60 backdrop-blur-xs"
            onClick={() => setMenuOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[82vw] bg-surface h-full shadow-2xl flex flex-col">
            <div className="bg-navy-gradient text-white p-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img
                  src="/assets/logo.jpg"
                  alt="Mapindo Logo"
                  className="w-11 h-11 rounded-full border-2 border-accent object-cover"
                />
                <div>
                  <p className="font-display font-bold text-lg leading-tight">
                    {user?.name || 'Guest'}
                  </p>
                  <p className="text-xs text-white/75">{user?.email}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/10"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
              {user?.role === 'customer' ? (
                <>
                  <Link
                    to="/services"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium text-ink hover:bg-background"
                  >
                    <Wrench className="w-4 h-4 text-secondary" />
                    Our Services
                  </Link>
                  <Link
                    to="/about"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium text-ink hover:bg-background"
                  >
                    <Info className="w-4 h-4 text-secondary" />
                    About Us
                  </Link>
                  <Link
                    to="/contact"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium text-ink hover:bg-background"
                  >
                    <Phone className="w-4 h-4 text-secondary" />
                    Contact Us
                  </Link>
                  <Link
                    to="/help"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium text-ink hover:bg-background"
                  >
                    <HelpCircle className="w-4 h-4 text-secondary" />
                    Help / FAQ
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    to="/admin"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium text-ink hover:bg-background"
                  >
                    <Wrench className="w-4 h-4 text-secondary" />
                    Repair Management
                  </Link>
                  <Link
                    to="/admin/reports"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium text-ink hover:bg-background"
                  >
                    <Info className="w-4 h-4 text-secondary" />
                    Workshop Reports
                  </Link>
                </>
              )}
            </nav>

            <div className="p-4 border-t border-border">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 min-h-[44px] rounded-xl bg-status-danger-bg text-status-danger font-semibold text-sm hover:opacity-90 transition"
              >
                <LogOut className="w-4 h-4" />
                Log Out
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
};
