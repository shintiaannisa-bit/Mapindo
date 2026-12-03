import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, CreditCard, FileSpreadsheet, Wrench } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { useAppStore } from '../../store/useAppStore';
import { useAuthStore } from '../../store/useAuthStore';
import { formatDateTime } from '../../utils/format';

export const NotificationsPage: React.FC = () => {
  const user = useAuthStore((s) => s.user);
  const { notifications, markNotificationRead, markAllNotificationsRead } =
    useAppStore();
  const navigate = useNavigate();

  const iconMap = {
    booking: <Bell className="w-4 h-4 text-primary" />,
    quote: <FileSpreadsheet className="w-4 h-4 text-accent" />,
    repair: <Wrench className="w-4 h-4 text-accent" />,
    payment: <CreditCard className="w-4 h-4 text-status-success" />,
    system: <Bell className="w-4 h-4 text-secondary" />,
  };

  return (
    <AppShell title="Notifications" showBack>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-extrabold text-primary">Notifications</h1>
          {notifications.some((n) => !n.read) && user && (
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<CheckCheck className="w-4 h-4" />}
              onClick={() => markAllNotificationsRead(user.id)}
            >
              Mark all read
            </Button>
          )}
        </div>

        {notifications.length === 0 ? (
          <EmptyState
            title="All caught up!"
            description="You have no notifications right now."
          />
        ) : (
          <div className="space-y-2.5">
            {notifications.map((n) => (
              <Card
                key={n.id}
                padding="sm"
                onClick={() => {
                  markNotificationRead(n.id);
                  if (n.bookingId) navigate(`/tracking/${n.bookingId}`);
                }}
                className={`cursor-pointer transition flex items-start gap-3 ${
                  !n.read ? 'border-accent/60 bg-accent-soft/20' : ''
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-background flex items-center justify-center shrink-0 mt-0.5">
                  {iconMap[n.type]}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-primary">{n.title}</p>
                    {!n.read && (
                      <span className="w-2 h-2 rounded-full bg-accent shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-ink mt-0.5">{n.message}</p>
                  <p className="text-[11px] text-ink-muted mt-1">
                    {formatDateTime(n.createdAt)}
                  </p>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
};
