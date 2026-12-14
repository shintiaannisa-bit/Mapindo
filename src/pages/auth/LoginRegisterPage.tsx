import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, Lock, Mail, Phone, User as UserIcon } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { useAppStore } from '../../store/useAppStore';
import { useAuthStore } from '../../store/useAuthStore';
import {
  isEmailOrPhone,
  isValidEmail,
  isValidPhone,
  validatePassword,
  validateRequired,
} from '../../utils/validation';

export const LoginRegisterPage: React.FC = () => {
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { login, register } = useAuthStore();
  const { addToast, loadUserData, loadAllBookings } = useAppStore();
  const navigate = useNavigate();
  const location = useLocation();
  const resetSuccessMessage =
    (location.state as { resetSuccessMessage?: string } | null)?.resetSuccessMessage || '';

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const nextErrors: Record<string, string> = {};

    if (!identifier.trim()) {
      nextErrors.identifier = 'Email or phone number is required.';
    } else if (!isEmailOrPhone(identifier)) {
      nextErrors.identifier = 'Enter a valid email address or phone number.';
    }
    const pwdErr = validatePassword(password);
    if (pwdErr) nextErrors.password = pwdErr;

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});

    setIsSubmitting(true);
    try {
      const user = await login(identifier, password);
      if (user.role === 'admin') {
        loadAllBookings();
        addToast('success', 'Signed in as Workshop Admin.');
        navigate('/admin/quotes');
      } else {
        loadUserData(user.id);
        addToast('success', `Welcome back, ${user.name}!`);
        navigate('/');
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const nextErrors: Record<string, string> = {};

    const nameErr = validateRequired(regName, 'Full name');
    if (nameErr) nextErrors.regName = nameErr;

    if (!regEmail.trim()) nextErrors.regEmail = 'Email is required.';
    else if (!isValidEmail(regEmail)) nextErrors.regEmail = 'Enter a valid email address.';

    if (!regPhone.trim()) nextErrors.regPhone = 'Phone number is required.';
    else if (!isValidPhone(regPhone)) nextErrors.regPhone = 'Enter a valid phone number.';

    const pwdErr = validatePassword(regPassword);
    if (pwdErr) nextErrors.regPassword = pwdErr;

    if (regConfirm !== regPassword) {
      nextErrors.regConfirm = 'Passwords do not match.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});

    setIsSubmitting(true);
    try {
      const user = await register({
        name: regName,
        email: regEmail,
        phone: regPhone,
        password: regPassword,
      });
      loadUserData(user.id);
      addToast('success', 'Account created! Welcome to Mapindo Auto Repair.');
      navigate('/');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col lg:grid lg:grid-cols-2">
      {/* Brand Panel: top banner on mobile, full left half on laptop */}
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

          <ul className="hidden lg:block mt-8 space-y-3 text-sm text-white/85">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
              Transparent itemised quotes with locked pricing
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
              Real-time 6-stage repair progress &amp; photo updates
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
              Heated oven spray booth &amp; 6-month paint warranty
            </li>
          </ul>
        </div>
      </div>

      {/* Form Panel */}
      <div className="flex-1 flex items-start lg:items-center justify-center px-4 -mt-5 lg:mt-0 pb-10 lg:p-12">
        <Card className="w-full max-w-md p-6">
          <div className="grid grid-cols-2 bg-background p-1 rounded-xl mb-5">
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setErrors({});
                setFormError('');
              }}
              className={`min-h-[40px] rounded-lg text-sm font-semibold transition ${
                tab === 'login'
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('register');
                setErrors({});
                setFormError('');
              }}
              className={`min-h-[40px] rounded-lg text-sm font-semibold transition ${
                tab === 'register'
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Register
            </button>
          </div>

          {resetSuccessMessage && (
            <div
              role="status"
              className="mb-4 p-3 rounded-xl bg-status-success-bg text-status-success text-xs font-medium"
            >
              {resetSuccessMessage}
            </div>
          )}

          {formError && (
            <div
              role="alert"
              className="mb-4 p-3 rounded-xl bg-status-danger-bg text-status-danger text-xs font-medium"
            >
              {formError}
            </div>
          )}

          {tab === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4" noValidate>
              <Input
                label="Email / Phone Number"
                placeholder="Enter your email or phone"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                error={errors.identifier}
                leftIcon={<Mail className="w-4 h-4" />}
              />
              <div>
                <Input
                  label="Password"
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  error={errors.password}
                  leftIcon={<Lock className="w-4 h-4" />}
                />
                <div className="mt-1.5 text-right">
                  <Link
                    to="/forgot-password"
                    className="text-xs font-semibold text-secondary hover:text-accent hover:underline"
                  >
                    Forgot Password?
                  </Link>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <label className="inline-flex items-center gap-2 text-xs text-ink-muted cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-border text-accent focus:ring-accent"
                  />
                  Remember me
                </label>
              </div>

              <Button type="submit" fullWidth size="lg" isLoading={isSubmitting}>
                Login
              </Button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-3.5" noValidate>
              <Input
                label="Full Name"
                placeholder="e.g. Raisha Aindy"
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                error={errors.regName}
                leftIcon={<UserIcon className="w-4 h-4" />}
              />
              <Input
                label="Email"
                type="email"
                placeholder="you@example.com"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                error={errors.regEmail}
                leftIcon={<Mail className="w-4 h-4" />}
              />
              <Input
                label="Phone Number"
                type="tel"
                placeholder="+62 812 3456 7890"
                value={regPhone}
                onChange={(e) => setRegPhone(e.target.value)}
                error={errors.regPhone}
                leftIcon={<Phone className="w-4 h-4" />}
              />
              <Input
                label="Password"
                type="password"
                placeholder="Minimum 6 characters"
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                error={errors.regPassword}
                leftIcon={<Lock className="w-4 h-4" />}
              />
              <Input
                label="Confirm Password"
                type="password"
                placeholder="Re-enter password"
                value={regConfirm}
                onChange={(e) => setRegConfirm(e.target.value)}
                error={errors.regConfirm}
                leftIcon={<Lock className="w-4 h-4" />}
              />
              <Button type="submit" fullWidth size="lg" isLoading={isSubmitting}>
                Create Account
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
};
