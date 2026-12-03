import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, Clock } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { bookingService } from '../../services/bookingService';
import { useBookingDraftStore } from '../../store/useBookingDraftStore';
import { formatCurrency } from '../../utils/format';

export const ServiceDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const setServiceIds = useBookingDraftStore((s) => s.setServiceIds);

  const service = bookingService.getServices().find((s) => s.slug === slug);

  if (!service) {
    return (
      <AppShell title="Service Not Found" showBack>
        <EmptyState
          title="Service not found"
          description="The requested service could not be found."
          actionLabel="View All Services"
          onAction={() => navigate('/services')}
        />
      </AppShell>
    );
  }

  const handleBookService = () => {
    setServiceIds([service.id]);
    navigate('/book');
  };

  return (
    <AppShell title={service.name} showBack>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 rounded-2xl overflow-hidden shadow-card">
          <img
            src={service.imageUrl}
            alt={service.name}
            className="w-full h-52 md:h-72 lg:h-96 object-cover"
          />
        </div>

        <div className="lg:col-span-6 space-y-4">
          <Card>
            <div className="flex items-start justify-between gap-2">
              <div>
                <h1 className="text-2xl lg:text-3xl font-extrabold text-primary">
                  {service.name}
                </h1>
                <p className="text-xs text-ink-muted inline-flex items-center gap-1 mt-1">
                  <Clock className="w-3.5 h-3.5 text-secondary" />
                  Estimated duration: {service.estimatedDays}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[11px] text-ink-muted">Guide starts from</p>
                <p className="text-lg font-extrabold text-accent">
                  {formatCurrency(service.basePrice)}
                </p>
              </div>
            </div>

            <p className="text-sm text-ink mt-3 leading-relaxed">
              {service.description}
            </p>

            <div className="mt-4 pt-4 border-t border-border">
              <h2 className="text-sm font-bold text-primary mb-2.5">
                What&apos;s Included
              </h2>
              <ul className="space-y-2">
                {service.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2 text-xs text-ink">
                    <CheckCircle2 className="w-4 h-4 text-status-success shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Card>

          <Button fullWidth size="lg" onClick={handleBookService}>
            Book Service
          </Button>
        </div>
      </div>
    </AppShell>
  );
};
