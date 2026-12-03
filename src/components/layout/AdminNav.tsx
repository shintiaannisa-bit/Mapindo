import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { BarChart3, ClipboardList, FileSpreadsheet, LogOut } from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';

export const AdminNav: React.FC = () => {
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 bg-surface border-t border-border shadow-nav z-30"
      aria-label="Admin navigation"
    >
      <div className="grid grid-cols-4 h-16 max-w-2xl mx-auto">
        <NavLink
          to="/admin/quotes"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              isActive ? 'text-accent' : 'text-ink-muted hover:text-primary'
            }`
          }
        >
          <FileSpreadsheet className="w-5 h-5" />
          <span>Quotes</span>
        </NavLink>
        <NavLink
          to="/admin"
          end
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              isActive ? 'text-accent' : 'text-ink-muted hover:text-primary'
            }`
          }
        >
          <ClipboardList className="w-5 h-5" />
          <span>Repairs</span>
        </NavLink>
        <NavLink
          to="/admin/reports"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              isActive ? 'text-accent' : 'text-ink-muted hover:text-primary'
            }`
          }
        >
          <BarChart3 className="w-5 h-5" />
          <span>Reports</span>
        </NavLink>
        <button
          type="button"
          onClick={() => {
            logout();
            navigate('/login');
          }}
          className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-ink-muted hover:text-status-danger transition-colors"
        >
          <LogOut className="w-5 h-5" />
          <span>Log Out</span>
        </button>
      </div>
    </nav>
  );
};
