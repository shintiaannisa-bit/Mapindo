import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Eye, EyeOff, Lock } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { authService } from '../../services/authService';
import { useAppStore } from '../../store/useAppStore';
import { validatePassword } from '../../utils/validation';

export const ResetPasswordPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const navigate = useNavigate();
  const addToast = useAppStore((s) => s.addToast);

  const [isValidating, setIsValidating] = useState(true);
  const [isTokenValid, setIsTokenValid] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    const check = async () => {
      if (!token) {
        if (active) {
          setIsTokenValid(false);
          setIsValidating(false);
        }
        return;
      }
      const valid = await authService.validateResetToken(token);
      if (active) {
        setIsTokenValid(valid);
        setIsValidating(false);
      }
    };
    check();
    return () => {
      active = false;
    };
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const nextErrors: Record<string, string> = {};

    const pwdErr = validatePassword(newPassword);
    if (pwdErr) nextErrors.newPassword = pwdErr;

    if (!confirmPassword) {
      nextErrors.confirmPassword = 'Please confirm your new password.';
    } else if (newPassword !== confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});

    setIsSubmitting(true);
    try {
      const res = await authService.resetPassword({
        token,
        newPassword,
        confirmPassword,
      });
      addToast('success', res.message);
      navigate('/login', {
        replace: true,
        state: { resetSuccessMessage: res.message },
      });
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Failed to reset password.'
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
              Reset Password
            </h2>
            <p className="text-xs text-ink-muted mt-1">
              Create a new password for your Mapindo Auto Repair account.
            </p>
          </div>

          {isValidating ? (
            <p className="text-xs text-ink-muted py-4 text-center">
              Verifying reset link...
            </p>
          ) : !isTokenValid ? (
            <div className="space-y-4">
              <div
                role="alert"
                className="p-4 rounded-xl bg-status-danger-bg text-status-danger text-xs font-medium flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  This password reset link is invalid or has expired. Please request a new reset link.
                </span>
              </div>
              <Link to="/forgot-password" className="block">
                <Button fullWidth size="lg">
                  Request New Reset Link
                </Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {formError && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-status-danger-bg text-status-danger text-xs font-medium"
                >
                  {formError}
                </div>
              )}

              <div className="relative">
                <Input
                  label="New Password"
                  type={showNew ? 'text' : 'password'}
                  placeholder="Minimum 6 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  error={errors.newPassword}
                  leftIcon={<Lock className="w-4 h-4" />}
                  className="pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowNew((s) => !s)}
                  className="absolute right-3 top-[31px] text-ink-muted hover:text-primary p-1"
                  aria-label={showNew ? 'Hide password' : 'Show password'}
                >
                  {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              <div className="relative">
                <Input
                  label="Confirm New Password"
                  type={showConfirm ? 'text' : 'password'}
                  placeholder="Re-enter new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  error={errors.confirmPassword}
                  leftIcon={<Lock className="w-4 h-4" />}
                  className="pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((s) => !s)}
                  className="absolute right-3 top-[31px] text-ink-muted hover:text-primary p-1"
                  aria-label={showConfirm ? 'Hide password' : 'Show password'}
                >
                  {showConfirm ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>

              <Button
                type="submit"
                fullWidth
                size="lg"
                isLoading={isSubmitting}
              >
                Reset Password
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
};
