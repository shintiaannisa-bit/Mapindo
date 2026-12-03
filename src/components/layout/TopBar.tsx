import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, Search, ShieldCheck, User as UserIcon } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { useAuthStore } from '../../store/useAuthStore';

interface TopBarProps {
  title?: string;
}

export const TopBar: React.FC<TopBarProps> = ({ title }) => {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const notifications = useAppStore((s) => s.notifications);
  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    if (user?.role === 'admin') {
      navigate(`/admin?q=${encodeURIComponent(query.trim())}`);
    } else {
      navigate('/services');
    }
  };

  return (
    <header className="hidden lg:flex items-center justify-between gap-4 h-16 px-8 bg-surface border-b border-border sticky top-0 z-20">
      <div className="flex items-center gap-3 min-w-0">
        <h1 className="font-display text-2xl font-extrabold text-primary truncate">
          {title || (user?.role === 'admin' ? 'Workshop Dashboard' : 'Mapindo Auto Repair')}
        </h1>
        {user?.role === 'admin' && (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-accent-soft text-accent text-xs font-bold">
            <ShieldCheck className="w-3.5 h-3.5" />
            Admin
          </span>
        )}
      </div>

      <div className="flex items-center gap-3">
        <form onSubmit={handleSearch} className="relative w-72">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              user?.role === 'admin'
                ? 'Search booking code or customer...'
                : 'Search services...'
            }
            className="w-full h-10 pl-9 pr-3 rounded-xl border border-border bg-background text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-secondary/40"
          />
        </form>

        {user?.role === 'customer' && (
          <Link
            to="/notifications"
            className="relative w-10 h-10 rounded-xl border border-border flex items-center justify-center text-primary hover:bg-background transition"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-accent text-white text-[10px] font-bold flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </Link>
        )}

        <Link
          to={user?.role === 'admin' ? '/admin/reports' : '/profile'}
          className="flex items-center gap-2 pl-2 pr-3 h-10 rounded-xl border border-border hover:bg-background transition"
        >
          <div className="w-7 h-7 rounded-full bg-primary text-white flex items-center justify-center text-xs font-bold">
            <UserIcon className="w-3.5 h-3.5" />
          </div>
          <span className="text-xs font-bold text-primary">
            {user?.name?.split(' ')[0]}
          </span>
        </Link>
      </div>
    </header>
  );
};
