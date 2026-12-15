import React, { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { RouteGuard } from './components/guards/RouteGuard';
import { SplashScreen } from './components/layout/SplashScreen';
import { ToastContainer } from './components/ui/Toast';
import { AdminOrdersPage } from './pages/admin/AdminOrdersPage';
import { AdminQCPage } from './pages/admin/AdminQCPage';
import { AdminQuoteDetailPage } from './pages/admin/AdminQuoteDetailPage';
import { AdminQuotesPage } from './pages/admin/AdminQuotesPage';
import { AdminReportsPage } from './pages/admin/AdminReportsPage';
import { AdminUpdatePage } from './pages/admin/AdminUpdatePage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';
import { LoginRegisterPage } from './pages/auth/LoginRegisterPage';
import { AboutPage } from './pages/customer/AboutPage';
import { BookingConfirmationPage } from './pages/customer/BookingConfirmationPage';
import { BookServicePage } from './pages/customer/BookServicePage';
import { ContactPage } from './pages/customer/ContactPage';
import { DamageReportPage } from './pages/customer/DamageReportPage';
import { HelpFaqPage } from './pages/customer/HelpFaqPage';
import { HistoryPage } from './pages/customer/HistoryPage';
import { HomePage } from './pages/customer/HomePage';
import { NotificationsPage } from './pages/customer/NotificationsPage';
import { PaymentPage } from './pages/customer/PaymentPage';
import { PickupReviewPage } from './pages/customer/PickupReviewPage';
import { ProfilePage } from './pages/customer/ProfilePage';
import { RepairTrackingPage } from './pages/customer/RepairTrackingPage';
import { RewardsPage } from './pages/customer/RewardsPage';
import { ServiceDetailPage } from './pages/customer/ServiceDetailPage';
import { ServicesPage } from './pages/customer/ServicesPage';
import { useAppStore } from './store/useAppStore';
import { useAuthStore } from './store/useAuthStore';

export const App: React.FC = () => {
  const [showSplash, setShowSplash] = useState(true);
  const { user, isLoading, initAuth } = useAuthStore();
  const { loadUserData, loadAllBookings } = useAppStore();

  useEffect(() => {
    initAuth();
    const timer = setTimeout(() => setShowSplash(false), 900);
    return () => clearTimeout(timer);
  }, [initAuth]);

  useEffect(() => {
    if (user) {
      if (user.role === 'admin') {
        loadAllBookings();
      } else {
        loadUserData(user.id);
      }
    }
  }, [user, loadUserData, loadAllBookings]);

  if (showSplash || isLoading) {
    return <SplashScreen />;
  }

  return (
    <BrowserRouter>
      <ToastContainer />
      <Routes>
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/login" element={<LoginRegisterPage />} />

        {/* Customer Routes */}
        <Route
          path="/"
          element={
            <RouteGuard allowedRole="customer">
              <HomePage />
            </RouteGuard>
          }
        />
        <Route
          path="/services"
          element={
            <RouteGuard allowedRole="customer">
              <ServicesPage />
            </RouteGuard>
          }
        />
        <Route
          path="/services/:slug"
          element={
            <RouteGuard allowedRole="customer">
              <ServiceDetailPage />
            </RouteGuard>
          }
        />
        <Route
          path="/book"
          element={
            <RouteGuard allowedRole="customer">
              <BookServicePage />
            </RouteGuard>
          }
        />
        <Route
          path="/book/damage-report"
          element={
            <RouteGuard allowedRole="customer">
              <DamageReportPage />
            </RouteGuard>
          }
        />
        <Route
          path="/book/confirmation/:id"
          element={
            <RouteGuard allowedRole="customer">
              <BookingConfirmationPage />
            </RouteGuard>
          }
        />
        <Route
          path="/tracking"
          element={
            <RouteGuard allowedRole="customer">
              <RepairTrackingPage />
            </RouteGuard>
          }
        />
        <Route
          path="/tracking/:id"
          element={
            <RouteGuard allowedRole="customer">
              <RepairTrackingPage />
            </RouteGuard>
          }
        />
        <Route
          path="/payment/:id"
          element={
            <RouteGuard allowedRole="customer">
              <PaymentPage />
            </RouteGuard>
          }
        />
        <Route
          path="/pickup/:id"
          element={
            <RouteGuard allowedRole="customer">
              <PickupReviewPage />
            </RouteGuard>
          }
        />
        <Route
          path="/history"
          element={
            <RouteGuard allowedRole="customer">
              <HistoryPage />
            </RouteGuard>
          }
        />
        <Route
          path="/profile"
          element={
            <RouteGuard allowedRole="customer">
              <ProfilePage />
            </RouteGuard>
          }
        />
        <Route
          path="/rewards"
          element={
            <RouteGuard allowedRole="customer">
              <RewardsPage />
            </RouteGuard>
          }
        />
        <Route
          path="/notifications"
          element={
            <RouteGuard allowedRole="customer">
              <NotificationsPage />
            </RouteGuard>
          }
        />
        <Route
          path="/about"
          element={
            <RouteGuard allowedRole="customer">
              <AboutPage />
            </RouteGuard>
          }
        />
        <Route
          path="/contact"
          element={
            <RouteGuard allowedRole="customer">
              <ContactPage />
            </RouteGuard>
          }
        />
        <Route
          path="/help"
          element={
            <RouteGuard allowedRole="customer">
              <HelpFaqPage />
            </RouteGuard>
          }
        />

        {/* Admin Routes */}
        <Route
          path="/admin"
          element={
            <RouteGuard allowedRole="admin">
              <AdminOrdersPage />
            </RouteGuard>
          }
        />
        <Route
          path="/admin/quotes"
          element={
            <RouteGuard allowedRole="admin">
              <AdminQuotesPage />
            </RouteGuard>
          }
        />
        <Route
          path="/admin/quotes/:id"
          element={
            <RouteGuard allowedRole="admin">
              <AdminQuoteDetailPage />
            </RouteGuard>
          }
        />
        <Route
          path="/admin/orders/:id/update"
          element={
            <RouteGuard allowedRole="admin">
              <AdminUpdatePage />
            </RouteGuard>
          }
        />
        <Route
          path="/admin/orders/:id/qc"
          element={
            <RouteGuard allowedRole="admin">
              <AdminQCPage />
            </RouteGuard>
          }
        />
        <Route
          path="/admin/reports"
          element={
            <RouteGuard allowedRole="admin">
              <AdminReportsPage />
            </RouteGuard>
          }
        />

        {/* Fallback */}
        <Route
          path="*"
          element={
            <Navigate
              to={
                user
                  ? user.role === 'admin'
                    ? '/admin/quotes'
                    : '/'
                  : '/login'
              }
              replace
            />
          }
        />
      </Routes>
    </BrowserRouter>
  );
};

export default App;