import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  ClipboardList,
  FileSpreadsheet,
  HelpCircle,
  History,
  Home,
  Info,
  LogOut,
  Phone,
  User as UserIcon,
  Wrench,
} from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';

export const Sidebar: React.FC = () => {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin';

  const customerLinks = [
    { to: '/', label: 'Home', icon: Home, end: true },
    { to: '/services', label: 'Services', icon: Wrench },
    { to: '/book', label: 'Book Service', icon: ClipboardList },
    { to: '/tracking', label: 'Repair Tracking', icon: Activity },
    { to: '/history', label: 'Service History', icon: History },
    { to: '/profile', label: 'Profile', icon: UserIcon },
  ];

  const secondaryLinks = [
    { to: '/about', label: 'About Us', icon: Info },
    { to: '/contact', label: 'Contact Us', icon: Phone },
    { to: '/help', label: 'Help / FAQ', icon: HelpCircle },
  ];

  const adminLinks = [
    { to: '/admin/quotes', label: 'Quote Management', icon: FileSpreadsheet },
    { to: '/admin', label: 'Repair Management', icon: ClipboardList, end: true },
    { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-primary-dark text-white min-h-screen sticky top-0 h-screen border-r border-white/10">
      {/* Brand */}
      <div className="p-5 border-b border-white/10 flex items-center gap-3">
        <img
          src="/assets/logo.jpg"
          alt="Mapindo Auto Repair"
          className="w-11 h-11 rounded-full object-cover border-2 border-accent shrink-0"
        />
        <div className="min-w-0">
          <p className="font-display text-xl font-extrabold tracking-wide uppercase leading-none">
            MAPINDO
          </p>
          <p className="text-[11px] text-secondary-light font-semibold uppercase tracking-wider mt-0.5">
            Auto Repair
          </p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto" aria-label="Sidebar navigation">
        <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-white/45 mb-2">
          {isAdmin ? 'Workshop Admin' : 'Main Menu'}
        </p>
        {(isAdmin ? adminLinks : customerLinks).map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                isActive
                  ? 'bg-accent text-white shadow-sm'
                  : 'text-white/80 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}

        {!isAdmin && (
          <>
            <p className="px-3 pt-5 text-[10px] font-bold uppercase tracking-widest text-white/45 mb-2">
              Workshop Info
            </p>
            {secondaryLinks.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                    isActive
                      ? 'bg-white/15 text-white'
                      : 'text-white/70 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </NavLink>
            ))}
          </>
        )}
      </nav>

      {/* User & Logout */}
      <div className="p-4 border-t border-white/10 space-y-3">
        <div className="flex items-center gap-3 px-1">
          <div className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center font-display font-bold text-base shrink-0">
            {user?.name?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold truncate">{user?.name}</p>
            <p className="text-[11px] text-white/60 truncate">{user?.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 min-h-[40px] rounded-xl bg-white/10 hover:bg-status-danger text-white text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <LogOut className="w-4 h-4" />
          Log Out
        </button>
      </div>
    </aside>
  );
};
