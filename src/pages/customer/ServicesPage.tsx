import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Clock } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Card } from '../../components/ui/Card';
import { bookingService } from '../../services/bookingService';
import { formatCurrency } from '../../utils/format';

export const ServicesPage: React.FC = () => {
  const services = bookingService.getServices();
  const navigate = useNavigate();

  return (
    <AppShell title="Our Services">
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-extrabold text-primary">
            Our Services
          </h1>
          <p className="text-xs md:text-sm text-ink-muted">
            Select a workshop service to view details, pricing guide, and submit a booking request.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {services.map((srv) => (
            <Card
              key={srv.id}
              padding="none"
              className="overflow-hidden cursor-pointer hover:border-accent/60 transition flex flex-col"
              onClick={() => navigate(`/services/${srv.slug}`)}
            >
              <img
                src={srv.imageUrl}
                alt={srv.name}
                className="w-full h-44 object-cover"
              />
              <div className="p-4 flex-1 flex flex-col justify-between">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold text-primary">{srv.name}</h2>
                    <p className="text-xs text-ink-muted mt-0.5">
                      {srv.shortDescription}
                    </p>
                  </div>
                  <ArrowRight className="w-5 h-5 text-accent shrink-0 mt-1" />
                </div>
                <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1 text-ink-muted">
                    <Clock className="w-3.5 h-3.5" />
                    {srv.estimatedDays}
                  </span>
                  <span className="font-bold text-primary">
                    From {formatCurrency(srv.basePrice)}
                  </span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </AppShell>
  );
};
