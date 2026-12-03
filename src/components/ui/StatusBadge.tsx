import React from 'react';
import { BookingStatus } from '../../types';

interface StatusBadgeProps {
  status: BookingStatus | 'Paid' | 'Unpaid' | string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const styles: Record<string, string> = {
    Submitted: 'bg-status-info-bg text-status-info',
    Quoted: 'bg-accent-soft text-accent',
    Approved: 'bg-status-success-bg text-status-success',
    Declined: 'bg-status-danger-bg text-status-danger',
    Expired: 'bg-slate-200 text-slate-600',
    Received: 'bg-status-info-bg text-status-info',
    Inspection: 'bg-status-warning-bg text-status-warning',
    'Body Repair': 'bg-status-warning-bg text-status-warning',
    Painting: 'bg-status-warning-bg text-status-warning',
    'Quality Check': 'bg-secondary/15 text-secondary',
    'Ready for Pickup': 'bg-status-success-bg text-status-success',
    Completed: 'bg-status-success-bg text-status-success',
    Paid: 'bg-status-success-bg text-status-success',
    Unpaid: 'bg-status-danger-bg text-status-danger',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${
        styles[status] || 'bg-background text-ink-muted'
      }`}
    >
      {status}
    </span>
  );
};
