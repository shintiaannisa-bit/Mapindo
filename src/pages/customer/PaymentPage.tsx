import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  CreditCard,
  Lock,
  Smartphone,
} from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Modal } from '../../components/ui/Modal';
import { useAppStore } from '../../store/useAppStore';
import { PaymentMethodType } from '../../types';
import { formatCurrency } from '../../utils/format';

const EWALLETS = ['OVO', 'GoPay', 'Dana'];
const BANKS = ['BCA Virtual Account', 'Mandiri Virtual Account', 'BNI Virtual Account'];

export const PaymentPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { bookings, processPayment, addToast } = useAppStore();

  const booking = bookings.find((b) => b.id === id);

  const [method, setMethod] = useState<PaymentMethodType>('ewallet');
  const [ewalletProvider, setEwalletProvider] = useState('GoPay');
  const [bankProvider, setBankProvider] = useState('BCA Virtual Account');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  if (!booking || !booking.lockedQuote) {
    return (
      <AppShell title="Payment Details" showBack>
        <EmptyState
          title="No approved quote to pay"
          description="Payment is available only after you approve the workshop's final quote."
          actionLabel="View Tracking"
          onAction={() => navigate('/tracking')}
        />
      </AppShell>
    );
  }

  const lockedAmount = booking.lockedQuote.totalAmount;

  const handlePayNow = () => {
    setIsProcessing(true);
    setTimeout(() => {
      const provider =
        method === 'ewallet'
          ? ewalletProvider
          : method === 'bank_transfer'
          ? bankProvider
          : 'Credit/Debit Card';
      void processPayment({ bookingId: booking.id, method, provider })
        .then(() => {
          setShowSuccess(true);
          addToast('success', 'Payment successful!');
        })
        .catch((err) => {
          addToast('error', err instanceof Error ? err.message : 'Payment failed.');
        })
        .finally(() => {
          setIsProcessing(false);
        });
    }, 550);
  };

  return (
    <AppShell title="Payment Details" showBack>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Payment Methods */}
        <div className="lg:col-span-7 space-y-4">
          <Card className="space-y-3">
            <h2 className="text-lg font-bold text-primary">Select Payment Method</h2>

            <label
              className={`block p-3.5 rounded-xl border cursor-pointer transition ${
                method === 'bank_transfer'
                  ? 'border-accent bg-accent-soft/30'
                  : 'border-border hover:bg-background'
              }`}
            >
              <div className="flex items-center gap-3">
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={method === 'bank_transfer'}
                  onChange={() => setMethod('bank_transfer')}
                  className="text-accent focus:ring-accent"
                />
                <Building2 className="w-5 h-5 text-primary" />
                <span className="text-sm font-bold text-ink">Bank Transfer</span>
              </div>
              {method === 'bank_transfer' && (
                <div className="mt-3 pl-7 flex flex-wrap gap-2">
                  {BANKS.map((bank) => (
                    <button
                      key={bank}
                      type="button"
                      onClick={() => setBankProvider(bank)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                        bankProvider === bank
                          ? 'bg-primary text-white border-primary'
                          : 'bg-surface text-ink border-border'
                      }`}
                    >
                      {bank}
                    </button>
                  ))}
                </div>
              )}
            </label>

            <label
              className={`block p-3.5 rounded-xl border cursor-pointer transition ${
                method === 'ewallet'
                  ? 'border-accent bg-accent-soft/30'
                  : 'border-border hover:bg-background'
              }`}
            >
              <div className="flex items-center gap-3">
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={method === 'ewallet'}
                  onChange={() => setMethod('ewallet')}
                  className="text-accent focus:ring-accent"
                />
                <Smartphone className="w-5 h-5 text-secondary" />
                <span className="text-sm font-bold text-ink">
                  E-Wallet (OVO / GoPay / Dana)
                </span>
              </div>
              {method === 'ewallet' && (
                <div className="mt-3 pl-7 flex gap-2">
                  {EWALLETS.map((wallet) => (
                    <button
                      key={wallet}
                      type="button"
                      onClick={() => setEwalletProvider(wallet)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border ${
                        ewalletProvider === wallet
                          ? 'bg-accent text-white border-accent'
                          : 'bg-surface text-ink border-border'
                      }`}
                    >
                      {wallet}
                    </button>
                  ))}
                </div>
              )}
            </label>

            <label
              className={`block p-3.5 rounded-xl border cursor-pointer transition ${
                method === 'card'
                  ? 'border-accent bg-accent-soft/30'
                  : 'border-border hover:bg-background'
              }`}
            >
              <div className="flex items-center gap-3">
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={method === 'card'}
                  onChange={() => setMethod('card')}
                  className="text-accent focus:ring-accent"
                />
                <CreditCard className="w-5 h-5 text-accent" />
                <span className="text-sm font-bold text-ink">
                  Credit / Debit Card
                </span>
              </div>
              {method === 'card' && (
                <p className="mt-2 pl-7 text-xs text-ink-muted">
                  Visa / Mastercard ending in •••• 4242
                </p>
              )}
            </label>
          </Card>
        </div>

        {/* Right: Locked Order Summary */}
        <div className="lg:col-span-5 space-y-4">
          <Card className="bg-navy-gradient text-white border-0 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs text-white/75 uppercase tracking-wider font-semibold">
                Locked Quote Total
              </p>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 text-[10px] font-bold">
                <Lock className="w-3 h-3" /> Price Locked
              </span>
            </div>
            <p className="font-display text-3xl font-extrabold">
              {formatCurrency(lockedAmount)}
            </p>
            <p className="text-xs text-white/80">
              {booking.bookingCode} • {booking.vehicle.brand} {booking.vehicle.model}
            </p>
            <div className="pt-2 border-t border-white/15 text-xs space-y-1 text-white/80">
              {booking.lockedQuote.items.map((item) => (
                <div key={item.id} className="flex justify-between">
                  <span>{item.panelLabel}</span>
                  <span>{formatCurrency(item.finalPrice)}</span>
                </div>
              ))}
            </div>
          </Card>

          <Button
            fullWidth
            size="lg"
            isLoading={isProcessing}
            onClick={handlePayNow}
          >
            Pay Now ({formatCurrency(lockedAmount)})
          </Button>
        </div>
      </div>

      <Modal
        isOpen={showSuccess}
        onClose={() => setShowSuccess(false)}
        title="Payment Successful"
      >
        <div className="text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-status-success-bg text-status-success flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <div>
            <h4 className="text-xl font-extrabold text-primary">
              Payment Received!
            </h4>
            <p className="text-xs text-ink-muted mt-1">
              {formatCurrency(lockedAmount)} paid for {booking.bookingCode}.
            </p>
          </div>
          <Button
            fullWidth
            size="lg"
            onClick={() => {
              setShowSuccess(false);
              navigate(
                booking.qcResult?.passed
                  ? `/pickup/${booking.id}`
                  : `/tracking/${booking.id}`
              );
            }}
          >
            {booking.qcResult?.passed
              ? 'Proceed to Pickup & Review'
              : 'Back to Repair Tracking'}
          </Button>
        </div>
      </Modal>
    </AppShell>
  );
};
