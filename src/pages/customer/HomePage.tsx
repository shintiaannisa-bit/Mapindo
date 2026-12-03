import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Car,
  Paintbrush,
  Sparkles,
  Tag,
  Wrench,
} from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { bookingService } from '../../services/bookingService';
import { useAppStore } from '../../store/useAppStore';
import { useAuthStore } from '../../store/useAuthStore';
import { formatCurrency } from '../../utils/format';

export const HomePage: React.FC = () => {
  const user = useAuthStore((s) => s.user);
  const bookings = useAppStore((s) => s.bookings);
  const navigate = useNavigate();
  const services = bookingService.getServices();

  const activeRepair = bookings.find(
    (b) => b.status !== 'Completed' && b.status !== 'Declined' && b.status !== 'Expired'
  );

  const quickShortcuts = [
    {
      label: 'Body Repair',
      slug: 'body-repair',
      icon: Wrench,
      color: 'bg-primary/10 text-primary',
    },
    {
      label: 'Car Painting',
      slug: 'car-painting',
      icon: Paintbrush,
      color: 'bg-secondary/15 text-secondary',
    },
    {
      label: 'Modification',
      slug: 'modification',
      icon: Sparkles,
      color: 'bg-accent-soft text-accent',
    },
  ];

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Laptop 2-column top section: Hero left, Active Repair + Promo right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Hero */}
          <div className="lg:col-span-7 relative rounded-2xl overflow-hidden bg-hero-gradient text-white shadow-card min-h-[190px] lg:min-h-[260px] flex">
            <img
              src="https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1000&q=80"
              alt="Sports car in workshop"
              className="w-full h-full object-cover opacity-35 absolute inset-0"
            />
            <div className="relative z-10 bg-gradient-to-t from-primary-dark/95 via-primary-dark/55 to-transparent p-5 lg:p-7 flex flex-col justify-end w-full">
              <p className="text-[11px] font-bold uppercase tracking-widest text-accent">
                Welcome, {user?.name?.split(' ')[0] || 'Driver'}
              </p>
              <h1 className="text-2xl lg:text-4xl font-extrabold leading-tight mt-1">
                Professional Body Repair &amp; Painting Services
              </h1>
              <p className="hidden md:block text-xs lg:text-sm text-white/80 mt-1.5 max-w-lg">
                Submit damage photos, receive a transparent itemised quote, and track every stage in real time.
              </p>
              <div className="mt-4">
                <Button
                  size="md"
                  onClick={() => navigate('/book')}
                  leftIcon={<Car className="w-4 h-4" />}
                >
                  Book Now
                </Button>
              </div>
            </div>
          </div>

          {/* Right column: Active Repair + Promo */}
          <div className="lg:col-span-5 flex flex-col gap-4 justify-between">
            {activeRepair ? (
              <Card
                onClick={() => navigate(`/tracking/${activeRepair.id}`)}
                className="cursor-pointer hover:border-accent/60 transition flex-1 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                      Active Request / Repair
                    </span>
                    <StatusBadge status={activeRepair.status} />
                  </div>
                  <p className="text-xs font-bold text-secondary">
                    {activeRepair.bookingCode}
                  </p>
                  <p className="text-base font-bold text-ink mt-0.5">
                    {activeRepair.vehicle.brand} {activeRepair.vehicle.model}
                  </p>
                  <p className="text-xs text-ink-muted">
                    {activeRepair.serviceLabel}
                  </p>
                </div>
                <div className="mt-3 pt-3 border-t border-border flex items-center justify-between text-xs">
                  <span className="font-semibold text-accent inline-flex items-center gap-1">
                    {activeRepair.status === 'Quoted'
                      ? 'Review & Approve Quote'
                      : 'Track Repair'}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                  <span className="font-bold text-primary">
                    {activeRepair.lockedQuote
                      ? formatCurrency(activeRepair.lockedQuote.totalAmount)
                      : activeRepair.quote
                      ? formatCurrency(activeRepair.quote.totalAmount)
                      : 'Awaiting Quote'}
                  </span>
                </div>
              </Card>
            ) : (
              <Card className="flex-1 flex flex-col justify-center">
                <p className="text-sm font-bold text-primary">No Active Repairs</p>
                <p className="text-xs text-ink-muted mt-1">
                  Need dent removal, repainting, or body modification? Start a request in minutes.
                </p>
              </Card>
            )}

            <Card className="bg-navy-gradient text-white border-0">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-accent flex items-center justify-center shrink-0">
                  <Tag className="w-5 h-5 text-white" />
                </div>
                <div className="flex-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-accent-soft">
                    Multi-Panel Savings
                  </p>
                  <p className="text-sm font-bold leading-snug">
                    Up to 10% off when repairing 5+ panels!
                  </p>
                </div>
                <Button size="sm" variant="primary" onClick={() => navigate('/book')}>
                  Book
                </Button>
              </div>
            </Card>
          </div>
        </div>

        {/* Quick Service Shortcuts (Mobile/Tablet) */}
        <section className="lg:hidden">
          <div className="grid grid-cols-3 gap-3">
            {quickShortcuts.map(({ label, slug, icon: Icon, color }) => (
              <Link
                key={slug}
                to={`/services/${slug}`}
                className="bg-surface rounded-2xl border border-border/70 shadow-card p-3 flex flex-col items-center text-center gap-2 hover:border-accent/60 transition"
              >
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold text-primary leading-tight">
                  {label}
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Our Services (3-col on Laptop, 2-col on Tablet, 1-col on Phone) */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xl font-bold text-primary">Our Services</h2>
            <Link
              to="/services"
              className="text-xs font-semibold text-secondary hover:underline"
            >
              View All
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {services.map((srv) => (
              <Card
                key={srv.id}
                padding="none"
                className="overflow-hidden cursor-pointer hover:border-secondary/60 transition flex flex-col"
                onClick={() => navigate(`/services/${srv.slug}`)}
              >
                <img
                  src={srv.imageUrl}
                  alt={srv.name}
                  className="w-full h-36 object-cover"
                />
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-primary">{srv.name}</h3>
                    <p className="text-xs text-ink-muted mt-1">
                      {srv.shortDescription}
                    </p>
                  </div>
                  <div className="mt-3 pt-3 border-t border-border flex items-center justify-between text-xs">
                    <span className="font-bold text-primary">
                      From {formatCurrency(srv.basePrice)}
                    </span>
                    <span className="text-accent font-semibold inline-flex items-center gap-1">
                      Details <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
};
