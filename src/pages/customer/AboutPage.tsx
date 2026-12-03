import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, ShieldCheck, Users } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

export const AboutPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <AppShell title="About Us" showBack>
      <div className="space-y-4">
        <div className="rounded-2xl overflow-hidden shadow-card relative">
          <img
            src="https://images.unsplash.com/photo-1625047509168-a7026f36de04?auto=format&fit=crop&w=900&q=80"
            alt="Mapindo Auto Repair Workshop"
            className="w-full h-44 object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-primary-dark/90 via-primary-dark/30 to-transparent p-4 flex items-end">
            <h1 className="text-2xl font-extrabold text-white">
              About Mapindo Auto Repair
            </h1>
          </div>
        </div>

        <Card>
          <p className="text-sm text-ink leading-relaxed">
            <strong>Mapindo Auto Repair</strong> is a professional body repair and
            car painting workshop dedicated to restoring every vehicle to factory
            perfection. With certified technicians, computerized color matching,
            and heated dust-free paint booths, we deliver transparent, fast, and
            trustworthy automotive care.
          </p>
          <p className="text-xs font-semibold text-accent italic mt-3">
            &ldquo;Mapindo – Your Car, Our Priority&rdquo;
          </p>
        </Card>

        <div className="grid grid-cols-3 gap-3">
          <Card padding="sm" className="text-center">
            <Award className="w-6 h-6 text-accent mx-auto mb-1" />
            <p className="text-base font-extrabold text-primary">10+ Yrs</p>
            <p className="text-[11px] text-ink-muted">Experience</p>
          </Card>
          <Card padding="sm" className="text-center">
            <ShieldCheck className="w-6 h-6 text-secondary mx-auto mb-1" />
            <p className="text-base font-extrabold text-primary">6 Mo</p>
            <p className="text-[11px] text-ink-muted">Paint Warranty</p>
          </Card>
          <Card padding="sm" className="text-center">
            <Users className="w-6 h-6 text-primary mx-auto mb-1" />
            <p className="text-base font-extrabold text-primary">2,500+</p>
            <p className="text-[11px] text-ink-muted">Cars Restored</p>
          </Card>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" onClick={() => navigate('/contact')}>
            Learn More
          </Button>
          <Button variant="primary" onClick={() => navigate('/book')}>
            Book Now
          </Button>
        </div>
      </div>
    </AppShell>
  );
};
