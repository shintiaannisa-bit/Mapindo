import React from 'react';
import { Clock, ExternalLink, Mail, MapPin, MessageCircle } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Card } from '../../components/ui/Card';

export const ContactPage: React.FC = () => {
  return (
    <AppShell title="Contact Us" showBack>
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-extrabold text-primary">Contact Us</h1>
          <p className="text-xs text-ink-muted">
            Reach our workshop team for estimates, inquiries, or pickup updates.
          </p>
        </div>

        <Card className="space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-ink-muted">Address</p>
              <p className="text-sm font-semibold text-ink mt-0.5">
                Jl. Raya Bekasi Timur No.123, Bekasi
              </p>
            </div>
          </div>

          <a
            href="https://wa.me/6281234567890"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 p-3 rounded-xl bg-status-success-bg/50 border border-status-success/20 hover:bg-status-success-bg transition"
          >
            <div className="w-10 h-10 rounded-xl bg-status-success text-white flex items-center justify-center shrink-0">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <p className="text-xs font-semibold text-ink-muted">WhatsApp</p>
              <p className="text-sm font-bold text-primary">+62 812 3456 7890</p>
            </div>
            <ExternalLink className="w-4 h-4 text-status-success" />
          </a>

          <a
            href="mailto:cs@mapindo.id"
            className="flex items-center gap-3 p-3 rounded-xl bg-background hover:bg-border/40 transition"
          >
            <div className="w-10 h-10 rounded-xl bg-secondary/15 text-secondary flex items-center justify-center shrink-0">
              <Mail className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <p className="text-xs font-semibold text-ink-muted">Email</p>
              <p className="text-sm font-bold text-primary">cs@mapindo.id</p>
            </div>
            <ExternalLink className="w-4 h-4 text-secondary" />
          </a>

          <div className="flex items-start gap-3 pt-1">
            <div className="w-10 h-10 rounded-xl bg-accent-soft text-accent flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-ink-muted">
                Operating Hours
              </p>
              <p className="text-sm font-semibold text-ink mt-0.5">
                Mon – Sat : 08:00 – 20:00
              </p>
              <p className="text-xs text-ink-muted">Closed on Sundays</p>
            </div>
          </div>
        </Card>
      </div>
    </AppShell>
  );
};
