import { getApiUrl } from '../../config/api';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Copy,
  Crown,
  Gift,
  Sparkles,
  Ticket,
} from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { useAppStore } from '../../store/useAppStore';
import { useAuthStore } from '../../store/useAuthStore';
import { RewardItem, UserReward } from '../../types';

const API_BASE_URL = getApiUrl();;

const DEFAULT_REWARDS: RewardItem[] = [
  {
    id: 1,
    title: 'Free Exterior Wash & Wax',
    description: 'Complete exterior wash + protective wax coating after bodywork service',
    pointsRequired: 100,
    discountValue: 0,
  },
  {
    id: 2,
    title: 'IDR 50,000 Service Discount',
    description: 'Direct discount voucher for all body repair and painting services',
    pointsRequired: 150,
    discountValue: 50000,
  },
  {
    id: 3,
    title: 'Free Minor Scratch Polish',
    description: 'Fine scratch removal & buffing polish on 1 selected vehicle panel',
    pointsRequired: 250,
    discountValue: 0,
  },
];

export const RewardsPage: React.FC = () => {
  const { user, updateProfile } = useAuthStore();
  const { bookings, addToast } = useAppStore();
  const navigate = useNavigate();

  const [rewards, setRewards] = useState<RewardItem[]>(DEFAULT_REWARDS);
  const [myVouchers, setMyVouchers] = useState<UserReward[]>([]);
  const [redeemingId, setRedeemingId] = useState<number | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const userBookings = bookings.filter((b) => b.userId === user?.id);
  const completedCount = userBookings.filter(
    (b) => b.status.toLowerCase() === 'completed'
  ).length;
  const reviewCount = userBookings.filter((b) => Boolean(b.review)).length;
  const fallbackEarned =
    userBookings.length * 20 + completedCount * 100 + reviewCount * 30;

  const totalEarnedPoints = Math.max(
    user?.totalEarnedPoints ?? 0,
    fallbackEarned
  );
  const currentPoints =
    user?.points !== undefined ? user.points : totalEarnedPoints;

  useEffect(() => {
    if (!user) return;
    const localKey = `mapindo_vouchers_${user.id}`;
    const savedLocal = localStorage.getItem(localKey);
    if (savedLocal) {
      try {
        setMyVouchers(JSON.parse(savedLocal));
      } catch {
        // ignore parse error
      }
    }

    fetch(`${API_BASE_URL}?resource=rewards`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data?.rewards) && data.rewards.length > 0) {
          setRewards(data.rewards);
        }
        if (Array.isArray(data?.userRewards)) {
          const filtered = data.userRewards.filter(
            (v: UserReward) => v.userId === user.id
          );
          if (filtered.length > 0) {
            setMyVouchers(filtered);
            localStorage.setItem(localKey, JSON.stringify(filtered));
          }
        }
      })
      .catch(() => {
        // Fallback to DEFAULT_REWARDS & localStorage
      });
  }, [user]);

  const handleRedeem = async (reward: RewardItem) => {
    if (!user) return;
    if (currentPoints < reward.pointsRequired) {
      addToast('warning', 'You do not have enough points for this reward.');
      return;
    }

    setRedeemingId(reward.id);
    const localKey = `mapindo_vouchers_${user.id}`;

    try {
      const res = await fetch(`${API_BASE_URL}?resource=redeem`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, rewardId: reward.id }),
      });
      const data = await res.json();

      if (res.ok && data.success) {
        const newVoucher: UserReward = {
          id: Date.now(),
          userId: user.id,
          rewardId: reward.id,
          rewardTitle: reward.title,
          voucherCode: data.voucherCode,
          status: 'available',
          redeemedAt: new Date().toISOString(),
        };
        const updatedList = [newVoucher, ...myVouchers];
        setMyVouchers(updatedList);
        localStorage.setItem(localKey, JSON.stringify(updatedList));
        updateProfile({
          points: data.remainingPoints,
          totalEarnedPoints,
        });
        addToast('success', `Reward redeemed! Voucher code: ${data.voucherCode}`);
        setRedeemingId(null);
        return;
      }
    } catch {
      // Fallback if API is offline
    }

    const fallbackCode = `MAP-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    const newVoucher: UserReward = {
      id: Date.now(),
      userId: user.id,
      rewardId: reward.id,
      rewardTitle: reward.title,
      voucherCode: fallbackCode,
      status: 'available',
      redeemedAt: new Date().toISOString(),
    };
    const updatedList = [newVoucher, ...myVouchers];
    setMyVouchers(updatedList);
    localStorage.setItem(localKey, JSON.stringify(updatedList));
    updateProfile({
      points: currentPoints - reward.pointsRequired,
      totalEarnedPoints,
    });
    addToast('success', `Reward redeemed! Voucher code: ${fallbackCode}`);
    setRedeemingId(null);
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    addToast('info', `Code ${code} copied to clipboard!`);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <AppShell title="Rewards & Vouchers">
      <div className="max-w-2xl space-y-5">
        <button
          type="button"
          onClick={() => navigate('/profile')}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:text-accent transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Profile
        </button>

        {/* Points Balance Banner */}
        <Card className="bg-navy-gradient text-white flex items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/80 mb-1">
              <Crown className="w-4 h-4 text-yellow-400" />
              Your Loyalty Points Balance
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold">{currentPoints}</span>
              <span className="text-sm font-medium text-white/80">Points</span>
            </div>
            <p className="text-[11px] text-white/75 mt-1">
              +20 pts per booking • +100 pts per completed repair • +30 pts per review
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
            <Gift className="w-6 h-6 text-yellow-300" />
          </div>
        </Card>

        {/* Rewards Catalog */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-accent" />
            <h2 className="text-base font-extrabold text-primary">
              Rewards Catalog
            </h2>
          </div>

          <div className="space-y-3">
            {rewards.map((reward) => {
              const canRedeem = currentPoints >= reward.pointsRequired;
              return (
                <Card
                  key={reward.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm font-bold text-primary">
                        {reward.title}
                      </h3>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-accent-soft text-accent">
                        {reward.pointsRequired} Pts
                      </span>
                    </div>
                    <p className="text-xs text-ink-muted">
                      {reward.description}
                    </p>
                  </div>

                  <Button
                    size="sm"
                    disabled={!canRedeem || redeemingId === reward.id}
                    onClick={() => handleRedeem(reward)}
                    className="shrink-0"
                  >
                    {redeemingId === reward.id
                      ? 'Redeeming...'
                      : canRedeem
                      ? 'Redeem Points'
                      : `Need ${reward.pointsRequired - currentPoints} More Pts`}
                  </Button>
                </Card>
              );
            })}
          </div>
        </div>

        {/* Redeemed Vouchers */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Ticket className="w-4 h-4 text-secondary" />
            <h2 className="text-base font-extrabold text-primary">
              My Vouchers ({myVouchers.length})
            </h2>
          </div>

          {myVouchers.length === 0 ? (
            <Card className="text-center py-6">
              <p className="text-xs text-ink-muted">
                No vouchers redeemed yet. Earn points from your vehicle repairs and redeem them for rewards above!
              </p>
            </Card>
          ) : (
            <div className="space-y-2.5">
              {myVouchers.map((v) => (
                <Card
                  key={v.id}
                  className="flex items-center justify-between gap-3 border-l-4 border-l-accent"
                >
                  <div>
                    <p className="text-sm font-bold text-primary">
                      {v.rewardTitle}
                    </p>
                    <p className="text-xs font-mono font-bold text-accent mt-0.5">
                      {v.voucherCode}
                    </p>
                    <p className="text-[10px] text-ink-muted mt-0.5">
                      Show this voucher code to Mapindo workshop staff during payment
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopyCode(v.voucherCode)}
                    className="px-3 py-1.5 rounded-lg bg-background border border-border text-xs font-bold text-primary hover:bg-accent-soft/40 inline-flex items-center gap-1.5 shrink-0"
                  >
                    {copiedCode === v.voucherCode ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-status-success" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy
                      </>
                    )}
                  </button>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
};