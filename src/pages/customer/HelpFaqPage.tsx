import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Card } from '../../components/ui/Card';

const FAQS = [
  {
    q: 'How accurate is the online cost estimation?',
    a: 'Our online estimation gives a reliable baseline based on your selected service, vehicle model, and uploaded damage photos. Final confirmation is made after our technician performs the in-person inspection.',
  },
  {
    q: 'How long does body repair and painting take?',
    a: 'Minor dent and single-panel painting typically takes 2–3 days. Full-body resprays or multi-panel collision repairs take 4–6 days including curing and quality check.',
  },
  {
    q: 'How do I track my car repair progress?',
    a: 'Open the Track tab in the bottom navigation bar. You will see a real-time 6-step timeline from Received to Ready for Pickup, complete with timestamps and technician photos.',
  },
  {
    q: 'What payment methods are accepted?',
    a: 'We accept Bank Transfer (Virtual Account), E-Wallets (OVO, GoPay, Dana), and Credit/Debit Cards directly through the app.',
  },
  {
    q: 'Do you provide a warranty on paintwork?',
    a: 'Yes! All Car Painting and Body Repair services include a 6-month warranty covering peeling, fading, or clear-coat defects.',
  },
];

export const HelpFaqPage: React.FC = () => {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <AppShell title="Help / FAQ" showBack>
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-extrabold text-primary">
            Frequently Asked Questions
          </h1>
          <p className="text-xs text-ink-muted">
            Quick answers about booking, repair tracking, and payments.
          </p>
        </div>

        <div className="space-y-2.5">
          {FAQS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <Card key={item.q} padding="none" className="overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between gap-3 p-4 text-left min-h-[52px]"
                  aria-expanded={isOpen}
                >
                  <span className="text-sm font-bold text-primary">{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-ink-muted shrink-0 transition-transform ${
                      isOpen ? 'rotate-180 text-accent' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-4 pb-4 text-xs text-ink-muted leading-relaxed border-t border-border/60 pt-3">
                    {item.a}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
};
