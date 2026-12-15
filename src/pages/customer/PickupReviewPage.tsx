import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, MapPin, Star } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Textarea } from '../../components/ui/Textarea';
import { useAppStore } from '../../store/useAppStore';
import { useAuthStore } from '../../store/useAuthStore';

export const PickupReviewPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const { bookings, submitReview, addToast } = useAppStore();

  const booking = bookings.find((b) => b.id === id);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');

  if (!booking || !booking.qcResult?.passed || booking.payment?.status !== 'paid') {
    return (
      <AppShell title="Pickup & Review" showBack>
        <EmptyState
          title="Pickup not available yet"
          description="Pickup & Review unlocks after Quality Check passes and payment is completed."
          actionLabel="Back to Tracking"
          onAction={() => navigate(booking ? `/tracking/${booking.id}` : '/tracking')}
        />
      </AppShell>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) {
      setError('Please write a short review about your experience.');
      return;
    }
    if (!user) return;
    try {
      await submitReview({
        bookingId: booking.id,
        userId: user.id,
        rating,
        comment,
      });
      addToast('success', 'Thank you for your review!');
      navigate('/history');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit review.');
    }
  };

  return (
    <AppShell title="Pickup & Review" showBack>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-5 text-center py-6">
          <div className="w-14 h-14 rounded-full bg-status-success-bg text-status-success flex items-center justify-center mx-auto mb-3">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-extrabold text-primary">
            Service Completed!
          </h1>
          <p className="text-xs text-ink-muted mt-1">
            Your {booking.vehicle.brand} {booking.vehicle.model} is{' '}
            <strong className="text-accent">Ready for Pickup</strong>.
          </p>

          <div className="mt-4 p-3 rounded-xl bg-background text-left flex items-start gap-2.5 text-xs">
            <MapPin className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-primary">Mapindo Auto Repair Bekasi</p>
              <p className="text-ink-muted">
                Jl. Raya Bekasi Timur No.123 • Mon–Sat 08:00–20:00
              </p>
            </div>
          </div>
        </Card>

        <Card className="lg:col-span-7">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="text-center lg:text-left">
              <h2 className="text-lg font-bold text-primary">Rate Our Service</h2>
              <div className="flex items-center justify-center lg:justify-start gap-2 mt-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="p-1.5 rounded-lg hover:scale-110 transition"
                    aria-label={`Rate ${star} stars`}
                  >
                    <Star
                      className={`w-8 h-8 ${
                        star <= rating
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-border'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <Textarea
              label="Your Review"
              placeholder="Write a review (English or Bahasa Indonesia)..."
              value={comment}
              onChange={(e) => {
                setComment(e.target.value);
                if (error) setError('');
              }}
              error={error}
            />

            <Button type="submit" fullWidth size="lg">
              Submit Review
            </Button>
          </form>
        </Card>
      </div>
    </AppShell>
  );
};
