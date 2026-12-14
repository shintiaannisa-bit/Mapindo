import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Inbox, KeyRound, Mail } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { authService, SimulatedResetEmail } from '../../services/authService';
import { isValidEmail } from '../../utils/validation';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [confirmationMsg, setConfirmationMsg] = useState('');
  const [simulatedEmail, setSimulatedEmail] = useState<SimulatedResetEmail | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFormError('');
    setSimulatedEmail(null);

    if (!email.trim()) {
      setError('Email address is required.');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await authService.requestPasswordReset(email.trim());
      setConfirmationMsg(res.message);
      if (res.demoMode && res.simulatedEmail) {
        setSimulatedEmail(res.simulatedEmail);
      }
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to process your request.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col lg:grid lg:grid-cols-2">
      {/* Brand Panel */}
      <div className="bg-navy-gradient text-white px-6 pt-10 pb-10 lg:p-12 rounded-b-3xl lg:rounded-none flex flex-col items-center lg:items-start justify-center text-center lg:text-left shadow-md lg:shadow-none">
        <div className="max-w-md mx-auto lg:mx-0">
          <div className="w-24 h-24 lg:w-28 lg:h-28 mx-auto lg:mx-0 rounded-full bg-white p-1.5 shadow-lg mb-4">
            <img
              src="/assets/logo.jpg"
              alt="Mapindo Auto Repair"
              className="w-full h-full object-cover rounded-full"
            />
          </div>
          <h1 className="text-3xl lg:text-5xl font-extrabold tracking-wide uppercase">
            Mapindo Auto Repair
          </h1>
          <p className="text-xs lg:text-sm text-secondary-light uppercase tracking-widest font-semibold mt-1">
            Professional Finishing &amp; Bodywork
          </p>
          <p className="text-sm lg:text-base text-white/80 mt-3 italic">
            &ldquo;Mapindo – Your Car, Our Priority&rdquo;
          </p>
        </div>
      </div>

      {/* Form Panel */}
      <div className="flex-1 flex items-start lg:items-center justify-center px-4 -mt-5 lg:mt-0 pb-10 lg:p-12">
        <Card className="w-full max-w-md p-6 space-y-5">
          <div>
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-secondary hover:underline mb-3"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Login
            </Link>
            <h2 className="text-2xl font-extrabold text-primary">
              Forgot Password
            </h2>
            <p className="text-xs text-ink-muted mt-1">
              Enter your registered email address and we will send you a single-use password reset link.
            </p>
          </div>

          {formError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-status-danger-bg text-status-danger text-xs font-medium"
            >
              {formError}
            </div>
          )}

          {confirmationMsg ? (
            <div className="space-y-4">
              <div
                role="status"
                className="p-4 rounded-xl bg-status-success-bg text-status-success text-xs font-medium flex items-start gap-2.5"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{confirmationMsg}</span>
              </div>

              {simulatedEmail && (
                <div className="rounded-2xl border-2 border-accent/40 bg-accent-soft/20 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2 border-b border-border pb-2.5">
                    <div className="flex items-center gap-2 text-primary font-bold text-xs">
                      <Inbox className="w-4 h-4 text-accent" />
                      <span>Simulated Email Inbox</span>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-accent text-white text-[10px] font-bold uppercase tracking-wide">
                      Email Simulation – Demo Only
                    </span>
                  </div>

                  <div className="text-xs space-y-1">
                    <p className="text-ink-muted">
                      From: <strong className="text-ink">Mapindo Auto Repair &lt;no-reply@mapindo.id&gt;</strong>
                    </p>
                    <p className="text-ink-muted">
                      To: <strong className="text-ink">{simulatedEmail.toName} &lt;{simulatedEmail.to}&gt;</strong>
                    </p>
                    <p className="text-ink-muted">
                      Subject: <strong className="text-primary">{simulatedEmail.subject}</strong>
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-surface border border-border text-xs text-ink space-y-3">
                    <p>
                      Hello <strong>{simulatedEmail.toName}</strong>, click the button below to reset your Mapindo Auto Repair password. This link expires in{' '}
                      <strong>{simulatedEmail.expiresInMinutes} minutes</strong>.
                    </p>
                    <Button
                      fullWidth
                      size="md"
                      leftIcon={<KeyRound className="w-4 h-4" />}
                      onClick={() => navigate(simulatedEmail.resetPath)}
                    >
                      Reset Password
                    </Button>
                  </div>
                </div>
              )}

              <Link to="/login" className="block">
                <Button fullWidth variant="secondary" size="lg">
                  Return to Login
                </Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <Input
                label="Registered Email Address"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={error}
                leftIcon={<Mail className="w-4 h-4" />}
              />
              <Button
                type="submit"
                fullWidth
                size="lg"
                isLoading={isSubmitting}
              >
                Send Reset Link
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
};
