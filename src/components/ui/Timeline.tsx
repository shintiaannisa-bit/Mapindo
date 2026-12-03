import React from 'react';
import { Check, Clock } from 'lucide-react';
import { TimelineStep } from '../../types';
import { formatDateTime } from '../../utils/format';

interface TimelineProps {
  steps: TimelineStep[];
}

export const Timeline: React.FC<TimelineProps> = ({ steps }) => {
  return (
    <div className="space-y-0">
      {steps.map((step, index) => {
        const isLast = index === steps.length - 1;
        return (
          <div key={step.stage} className="relative flex gap-3.5 pb-6 last:pb-0">
            {!isLast && (
              <span
                className={`absolute left-[13px] top-7 bottom-0 w-0.5 ${
                  step.completed ? 'bg-primary' : 'bg-border'
                }`}
                aria-hidden="true"
              />
            )}
            <div
              className={`relative z-10 w-7 h-7 rounded-full flex items-center justify-center shrink-0 border-2 ${
                step.current
                  ? 'bg-accent border-accent text-white ring-4 ring-accent/20'
                  : step.completed
                  ? 'bg-primary border-primary text-white'
                  : 'bg-surface border-border text-ink-muted'
              }`}
            >
              {step.completed ? (
                <Check className="w-3.5 h-3.5" />
              ) : step.current ? (
                <Clock className="w-3.5 h-3.5" />
              ) : (
                <span className="w-2 h-2 rounded-full bg-border" />
              )}
            </div>

            <div className="flex-1 pt-0.5">
              <div className="flex items-center justify-between gap-2">
                <p
                  className={`text-sm font-semibold ${
                    step.current
                      ? 'text-accent'
                      : step.completed
                      ? 'text-primary'
                      : 'text-ink-muted'
                  }`}
                >
                  {step.stage}
                </p>
                {step.current && (
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-accent-soft text-accent">
                    Current
                  </span>
                )}
              </div>
              {step.timestamp && (
                <p className="text-xs text-ink-muted mt-0.5">
                  {formatDateTime(step.timestamp)}
                </p>
              )}
              {step.note && (
                <p className="text-xs text-ink mt-1 bg-background rounded-lg px-2.5 py-1.5">
                  {step.note}
                </p>
              )}
              {step.photoUrl && (
                <img
                  src={step.photoUrl}
                  alt={`${step.stage} progress`}
                  className="mt-2 w-full max-h-36 object-cover rounded-xl border border-border"
                />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
