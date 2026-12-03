import React from 'react';
import { useAuthStore } from '../../store/useAuthStore';
import { AdminNav } from './AdminNav';
import { BottomNav } from './BottomNav';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

interface AppShellProps {
  title?: string;
  showBack?: boolean;
  hideBottomNav?: boolean;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  title,
  showBack = false,
  hideBottomNav = false,
  children,
}) => {
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === 'admin';

  return (
    <div className="min-h-screen bg-background flex">
      {/* Persistent Left Sidebar on Laptop (>=1024px) */}
      <Sidebar />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile & Tablet Header (<1024px) */}
        <div className="lg:hidden">
          <Header title={title} showBack={showBack} />
        </div>

        {/* Laptop TopBar (>=1024px) */}
        <TopBar title={title} />

        {/* Centered content container (max 1280px on laptop, full mobile width on phone) */}
        <main
          className={`flex-1 w-full max-w-[1280px] mx-auto px-4 md:px-6 lg:px-8 pt-4 md:pt-6 ${
            hideBottomNav ? 'pb-8' : 'pb-24 lg:pb-10'
          }`}
        >
          {children}
        </main>

        {/* Bottom Nav only on Phone & Tablet (<1024px) */}
        {!hideBottomNav && (
          <div className="lg:hidden">
            {isAdmin ? <AdminNav /> : <BottomNav />}
          </div>
        )}
      </div>
    </div>
  );
};
