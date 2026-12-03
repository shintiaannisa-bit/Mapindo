import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Award,
  Car,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  Crown,
  Gift,
  Lock,
  LogOut,
  Plus,
  Settings,
  Sparkles,
  Star,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { Select } from '../../components/ui/Select';
import { useAppStore } from '../../store/useAppStore';
import { useAuthStore } from '../../store/useAuthStore';
import { MemberTier, PaintType, VehicleBodyClass } from '../../types';

export const ProfilePage: React.FC = () => {
  const { user, updateProfile, logout } = useAuthStore();
  const { bookings, vehicles, createVehicle, deleteVehicle, addToast } = useAppStore();
  const navigate = useNavigate();

  const [activeModal, setActiveModal] = useState<
    null | 'personal' | 'vehicles' | 'payments' | 'settings'
  >(null);

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');

  const [vBrand, setVBrand] = useState('');
  const [vModel, setVModel] = useState('');
  const [vYear, setVYear] = useState('2023');
  const [vPlate, setVPlate] = useState('');
  const [vColor, setVColor] = useState('');
  const [vBodyClass, setVBodyClass] = useState<VehicleBodyClass>('Hatchback');
  const [vPaintType, setVPaintType] = useState<PaintType>('Metallic');

  const [pushEnabled, setPushEnabled] = useState(true);

  // ===================== GAMIFICATION LOGIC =====================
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

  let tier: MemberTier = 'Bronze';
  let nextTier: MemberTier | null = 'Silver';
  let nextTierTarget = 200;
  let tierBenefit = 'Earn points on every booking and completed service';
  let tierBadgeStyle = 'bg-amber-700/15 text-amber-800 border-amber-600/30';

  if (totalEarnedPoints >= 500) {
    tier = 'Gold';
    nextTier = null;
    nextTierTarget = 500;
    tierBenefit = '10% labor discount + Free Interior Wash & Detailing';
    tierBadgeStyle = 'bg-yellow-500/20 text-yellow-800 border-yellow-500/40';
  } else if (totalEarnedPoints >= 200) {
    tier = 'Silver';
    nextTier = 'Gold';
    nextTierTarget = 500;
    tierBenefit = '5% bodywork labor discount + Free Paint Inspection';
    tierBadgeStyle = 'bg-slate-400/20 text-slate-800 border-slate-400/40';
  }

  const progressPercent = nextTier
    ? Math.min(100, Math.round((totalEarnedPoints / nextTierTarget) * 100))
    : 100;

  const badges = [
    {
      id: 'first-gloss',
      title: 'First Gloss',
      desc: 'Complete your 1st repair service',
      unlocked: completedCount >= 1,
      icon: Sparkles,
    },
    {
      id: 'bodywork-pro',
      title: 'Bodywork Pro',
      desc: 'Complete 3 bodywork services',
      unlocked: completedCount >= 3,
      icon: CheckCircle2,
    },
    {
      id: 'top-reviewer',
      title: 'Top Reviewer',
      desc: 'Submit at least 1 service review',
      unlocked: reviewCount >= 1,
      icon: Star,
    },
    {
      id: 'gold-vip',
      title: 'Gold VIP',
      desc: 'Reach 500 total loyalty points',
      unlocked: totalEarnedPoints >= 500,
      icon: Crown,
    },
  ];
  // ==============================================================

  const handleSavePersonal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    updateProfile({ name: name.trim(), phone: phone.trim() });
    addToast('success', 'Personal information updated.');
    setActiveModal(null);
  };

  const handleAddVehicle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !vBrand.trim() || !vModel.trim() || !vPlate.trim()) return;
    createVehicle({
      userId: user.id,
      brand: vBrand.trim(),
      model: vModel.trim(),
      year: Number(vYear) || 2023,
      plateNumber: vPlate.trim().toUpperCase(),
      color: vColor.trim() || 'Silver',
      bodyClass: vBodyClass,
      paintType: vPaintType,
    });
    setVBrand('');
    setVModel('');
    setVPlate('');
    setVColor('');
    addToast('success', 'Vehicle added to your garage.');
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <AppShell title="My Profile">
      <div className="max-w-2xl space-y-4">
        {/* Profile Header Card */}
        <Card className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-navy-gradient text-white flex items-center justify-center font-display text-2xl font-bold shrink-0">
            {user?.name?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-extrabold text-primary truncate">
                {user?.name}
              </h1>
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border inline-flex items-center gap-1 ${tierBadgeStyle}`}
              >
                <Crown className="w-3 h-3" />
                {tier} Member
              </span>
            </div>
            <p className="text-xs text-ink-muted truncate">{user?.email}</p>
            <p className="text-xs text-secondary font-medium">{user?.phone}</p>
          </div>
        </Card>

        {/* Gamification: Member Tier, Points & Progress Bar */}
        <Card className="space-y-3 border border-accent/20 bg-gradient-to-br from-white to-accent-soft/20">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                Mapindo Loyalty Points
              </p>
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-extrabold text-primary">
                  {currentPoints}
                </span>
                <span className="text-xs font-semibold text-accent">Points</span>
              </div>
            </div>
            <Button
              size="sm"
              leftIcon={<Gift className="w-4 h-4" />}
              onClick={() => navigate('/rewards')}
            >
              Redeem Rewards
            </Button>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-primary">
                {nextTier
                  ? `Progress to ${nextTier}`
                  : 'Highest Tier Unlocked (Gold VIP)'}
              </span>
              <span className="text-ink-muted">
                {nextTier
                  ? `${totalEarnedPoints} / ${nextTierTarget} pts`
                  : `${totalEarnedPoints} pts`}
              </span>
            </div>
            <div className="w-full h-2.5 bg-background rounded-full overflow-hidden border border-border">
              <div
                className="h-full bg-accent transition-all duration-500 rounded-full"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <p className="text-[11px] text-ink-muted">
              {nextTier
                ? `${nextTierTarget - totalEarnedPoints} more points to reach ${nextTier}. Active perk: ${tierBenefit}.`
                : `Active perk: ${tierBenefit}.`}
            </p>
          </div>
        </Card>

        {/* Gamification: Badges / Achievements */}
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-accent" />
              <h2 className="text-sm font-bold text-primary">
                Badges & Achievements
              </h2>
            </div>
            <span className="text-[11px] font-semibold text-ink-muted">
              {badges.filter((b) => b.unlocked).length}/{badges.length} Unlocked
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {badges.map((badge) => {
              const IconComp = badge.icon;
              return (
                <div
                  key={badge.id}
                  className={`p-2.5 rounded-xl border text-center transition ${
                    badge.unlocked
                      ? 'bg-accent-soft/30 border-accent/40 text-primary'
                      : 'bg-background/60 border-border text-ink-muted opacity-60'
                  }`}
                >
                  <div
                    className={`w-8 h-8 mx-auto mb-1.5 rounded-full flex items-center justify-center ${
                      badge.unlocked
                        ? 'bg-accent text-white'
                        : 'bg-border/70 text-ink-muted'
                    }`}
                  >
                    {badge.unlocked ? (
                      <IconComp className="w-4 h-4" />
                    ) : (
                      <Lock className="w-3.5 h-3.5" />
                    )}
                  </div>
                  <p className="text-xs font-bold leading-tight">
                    {badge.title}
                  </p>
                  <p className="text-[10px] mt-0.5 leading-snug">
                    {badge.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Menu List */}
        <Card padding="none" className="divide-y divide-border overflow-hidden">
          <button
            type="button"
            onClick={() => navigate('/rewards')}
            className="w-full flex items-center justify-between p-4 hover:bg-background transition text-left"
          >
            <div className="flex items-center gap-3">
              <Gift className="w-5 h-5 text-accent" />
              <div>
                <span className="text-sm font-semibold text-ink block">
                  Rewards & Vouchers
                </span>
                <span className="text-[11px] text-ink-muted">
                  Redeem {currentPoints} points for service discounts & free detailing
                </span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-ink-muted" />
          </button>

          <button
            type="button"
            onClick={() => setActiveModal('personal')}
            className="w-full flex items-center justify-between p-4 hover:bg-background transition text-left"
          >
            <div className="flex items-center gap-3">
              <UserIcon className="w-5 h-5 text-primary" />
              <span className="text-sm font-semibold text-ink">
                Personal Information
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-ink-muted" />
          </button>

          <button
            type="button"
            onClick={() => setActiveModal('vehicles')}
            className="w-full flex items-center justify-between p-4 hover:bg-background transition text-left"
          >
            <div className="flex items-center gap-3">
              <Car className="w-5 h-5 text-secondary" />
              <div>
                <span className="text-sm font-semibold text-ink block">
                  My Vehicles
                </span>
                <span className="text-[11px] text-ink-muted">
                  {vehicles.length} saved vehicle(s)
                </span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-ink-muted" />
          </button>

          <button
            type="button"
            onClick={() => setActiveModal('payments')}
            className="w-full flex items-center justify-between p-4 hover:bg-background transition text-left"
          >
            <div className="flex items-center gap-3">
              <CreditCard className="w-5 h-5 text-accent" />
              <span className="text-sm font-semibold text-ink">
                Payment Methods
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-ink-muted" />
          </button>

          <button
            type="button"
            onClick={() => setActiveModal('settings')}
            className="w-full flex items-center justify-between p-4 hover:bg-background transition text-left"
          >
            <div className="flex items-center gap-3">
              <Settings className="w-5 h-5 text-ink-muted" />
              <span className="text-sm font-semibold text-ink">Settings</span>
            </div>
            <ChevronRight className="w-4 h-4 text-ink-muted" />
          </button>
        </Card>

        <Button
          variant="danger"
          fullWidth
          leftIcon={<LogOut className="w-4 h-4" />}
          onClick={handleLogout}
        >
          Log Out
        </Button>
      </div>

      {/* Modals */}
      <Modal
        isOpen={activeModal === 'personal'}
        onClose={() => setActiveModal(null)}
        title="Personal Information"
      >
        <form onSubmit={handleSavePersonal} className="space-y-3.5">
          <Input
            label="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Input
            label="Phone Number"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <Button type="submit" fullWidth>
            Save Changes
          </Button>
        </form>
      </Modal>

      <Modal
        isOpen={activeModal === 'vehicles'}
        onClose={() => setActiveModal(null)}
        title="My Vehicles"
      >
        <div className="space-y-4">
          <div className="space-y-2">
            {vehicles.map((v) => (
              <div
                key={v.id}
                className="flex items-center justify-between p-3 rounded-xl bg-background border border-border"
              >
                <div>
                  <p className="text-sm font-bold text-primary">
                    {v.brand} {v.model} ({v.year})
                  </p>
                  <p className="text-xs text-ink-muted">
                    {v.plateNumber} • {v.bodyClass} • {v.paintType}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    deleteVehicle(v.id);
                    addToast('info', 'Vehicle removed.');
                  }}
                  className="p-2 text-status-danger hover:bg-status-danger-bg rounded-lg"
                  aria-label="Delete vehicle"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddVehicle}
            className="pt-3 border-t border-border space-y-2.5"
          >
            <p className="text-xs font-bold text-primary uppercase tracking-wider">
              Add New Vehicle
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Input
                placeholder="Brand (e.g. Honda)"
                value={vBrand}
                onChange={(e) => setVBrand(e.target.value)}
              />
              <Input
                placeholder="Model (e.g. Brio)"
                value={vModel}
                onChange={(e) => setVModel(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Input
                placeholder="Year"
                type="number"
                value={vYear}
                onChange={(e) => setVYear(e.target.value)}
              />
              <Input
                placeholder="Plate"
                value={vPlate}
                onChange={(e) => setVPlate(e.target.value)}
              />
              <Input
                placeholder="Color"
                value={vColor}
                onChange={(e) => setVColor(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Select
                value={vBodyClass}
                onChange={(e) => setVBodyClass(e.target.value as VehicleBodyClass)}
                options={[
                  { label: 'Small/City', value: 'Small/City' },
                  { label: 'Hatchback', value: 'Hatchback' },
                  { label: 'Sedan', value: 'Sedan' },
                  { label: 'SUV/MPV', value: 'SUV/MPV' },
                  { label: 'Luxury/Premium', value: 'Luxury/Premium' },
                ]}
              />
              <Select
                value={vPaintType}
                onChange={(e) => setVPaintType(e.target.value as PaintType)}
                options={[
                  { label: 'Solid', value: 'Solid' },
                  { label: 'Metallic', value: 'Metallic' },
                  { label: 'Pearl/Tri-coat', value: 'Pearl/Tri-coat' },
                ]}
              />
            </div>
            <Button type="submit" fullWidth size="sm" leftIcon={<Plus className="w-4 h-4" />}>
              Add Vehicle
            </Button>
          </form>
        </div>
      </Modal>

      <Modal
        isOpen={activeModal === 'payments'}
        onClose={() => setActiveModal(null)}
        title="Saved Payment Methods"
      >
        <div className="space-y-2.5">
          {user?.savedPaymentMethods && user.savedPaymentMethods.length > 0 ? (
            user.savedPaymentMethods.map((pm) => (
              <div
                key={pm.id}
                className="p-3 rounded-xl bg-background border border-border flex items-center justify-between"
              >
                <div>
                  <p className="text-sm font-bold text-primary">{pm.label}</p>
                  <p className="text-xs text-ink-muted">{pm.detail}</p>
                </div>
                {pm.isDefault && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-accent-soft text-accent">
                    Default
                  </span>
                )}
              </div>
            ))
          ) : (
            <p className="text-xs text-ink-muted">
              No saved payment methods yet.
            </p>
          )}
        </div>
      </Modal>

      <Modal
        isOpen={activeModal === 'settings'}
        onClose={() => setActiveModal(null)}
        title="App Settings"
      >
        <label className="flex items-center justify-between p-3 rounded-xl bg-background cursor-pointer">
          <div>
            <p className="text-sm font-bold text-primary">Repair Notifications</p>
            <p className="text-xs text-ink-muted">
              Receive real-time alerts for quotes and stage updates
            </p>
          </div>
          <input
            type="checkbox"
            checked={pushEnabled}
            onChange={(e) => setPushEnabled(e.target.checked)}
            className="w-5 h-5 text-accent rounded focus:ring-accent"
          />
        </label>
      </Modal>
    </AppShell>
  );
};