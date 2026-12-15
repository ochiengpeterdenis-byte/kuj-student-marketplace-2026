import React, { useState } from 'react';
import { Mail, Lock, User, Hash, Phone, ArrowRight, CheckCircle2, AlertCircle, KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { firebaseProjectId } from '../firebase/config';
import type { AppRoute } from '../types/marketplace';

interface AuthPageProps {
  mode: 'login' | 'register';
  onNavigate: (route: AppRoute) => void;
}

function formatAuthError(err: unknown, fallback: string): string {
  const msg = err instanceof Error ? err.message : fallback;
  const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';

  if (msg.includes('unauthorized-domain')) {
    return `Google Sign-In is not authorized for "${host}" on project "${firebaseProjectId}". Sign in or create an account with Email & Password above (works on any domain), or add "${host}" in Firebase Console → Authentication → Settings → Authorized domains.`;
  }
  if (msg.includes('operation-not-allowed')) {
    return `Email/Password sign-in is currently disabled on project "${firebaseProjectId}". In Firebase Console → Authentication → Sign-in method, click Email/Password → Enable → Save.`;
  }
  if (msg.includes('requests-from-referer') || msg.includes('API_KEY_HTTP_REFERRER_BLOCKED')) {
    return `Your Firebase Web API key blocks requests from "${host}". Allow "${host}/*" in Google Cloud Console → APIs & Services → Credentials.`;
  }
  if (msg.includes('popup-blocked')) {
    return 'Your browser blocked the Google sign-in popup. Please allow popups for this site or use Email & Password.';
  }
  if (msg.includes('popup-closed-by-user')) {
    return 'Google sign-in popup was closed before completing sign-in.';
  }
  if (msg.includes('invalid-credential') || msg.includes('wrong-password')) {
    return 'Invalid email or password. Please check your credentials and try again.';
  }
  if (msg.includes('email-already-in-use')) {
    return 'An account with this email already exists. Try signing in instead.';
  }
  return msg;
}

export function AuthPage({ mode, onNavigate }: AuthPageProps) {
  const { login, register, loginGoogle, resetPassword } = useAuth();

  // Shared & Login state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Register state
  const [fullName, setFullName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [phone, setPhone] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Reset password modal state
  const [showReset, setShowReset] = useState(false);
  const [resetEmail, setResetEmail] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      const signedUser = await login(email.trim(), password);
      const targetRoute: AppRoute =
        (signedUser.email || '').toLowerCase() === 'www.ochiengdenis@gmail.com'
          ? 'admin-dashboard'
          : 'buyer-dashboard';
      setFeedback({ type: 'success', text: 'Signed in successfully. Redirecting to your dashboard...' });
      setTimeout(() => onNavigate(targetRoute), 450);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: formatAuthError(err, 'Unable to sign in.'),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (password !== confirmPassword) {
      setFeedback({ type: 'error', text: 'Passwords do not match.' });
      return;
    }
    if (password.length < 6) {
      setFeedback({ type: 'error', text: 'Password must have at least 6 characters.' });
      return;
    }

    setSubmitting(true);
    try {
      const created = await register({
        fullName: fullName.trim(),
        studentId: studentId.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
      });
      const targetRoute: AppRoute =
        (created.email || '').toLowerCase() === 'www.ochiengdenis@gmail.com'
          ? 'admin-dashboard'
          : 'buyer-dashboard';
      setFeedback({
        type: 'success',
        text: 'Account created! A verification email was sent if enabled. Redirecting to your dashboard...',
      });
      setTimeout(() => onNavigate(targetRoute), 600);
    } catch (err) {
      setFeedback({ type: 'error', text: formatAuthError(err, 'Registration failed.') });
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setFeedback(null);
    setSubmitting(true);
    try {
      const signedUser = await loginGoogle();
      const targetRoute: AppRoute =
        (signedUser.email || '').toLowerCase() === 'www.ochiengdenis@gmail.com'
          ? 'admin-dashboard'
          : 'buyer-dashboard';
      setFeedback({ type: 'success', text: 'Google sign-in successful! Redirecting...' });
      setTimeout(() => onNavigate(targetRoute), 450);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: formatAuthError(err, 'Google sign-in could not be completed.'),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail.trim()) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await resetPassword(resetEmail.trim());
      setFeedback({
        type: 'success',
        text: `Password reset link sent to ${resetEmail.trim()}. Check your inbox.`,
      });
      setShowReset(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not send reset email.';
      setFeedback({ type: 'error', text: msg });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
      {/* Left Story / Context Panel */}
      <section className="lg:col-span-6 space-y-6">
        <p className="text-xs font-medium tracking-wider uppercase text-amber-300">
          Kampala University Jinja Campus
        </p>

        <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white leading-[1.1] [text-wrap:balance]">
          {mode === 'login' ? (
            <>
              Your Campus. <span className="text-emerald-300">Your Marketplace.</span> Your Product.
            </>
          ) : (
            <>
              Create Your <span className="text-emerald-300">Student Identity.</span> Start Connecting.
            </>
          )}
        </h1>

        <p className="text-base text-emerald-100/75 max-w-xl leading-relaxed">
          {mode === 'login'
            ? 'Connect with fellow Kampala University Jinja students, discover affordable textbooks, electronics, and hostel essentials, and manage your orders seamlessly.'
            : 'Become part of the Kampala University Jinja Student Marketplace. List items for sale, manage campus deliveries, and buy directly from peers.'}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <div className="glass-surface rounded-xl p-4">
            <p className="text-sm font-semibold text-white">Student Community</p>
            <p className="text-xs text-emerald-100/65 mt-1">Verified campus profiles</p>
          </div>
          <div className="glass-surface rounded-xl p-4">
            <p className="text-sm font-semibold text-white">Direct Messaging</p>
            <p className="text-xs text-emerald-100/65 mt-1">WhatsApp & campus pickup</p>
          </div>
          <div className="glass-surface rounded-xl p-4">
            <p className="text-sm font-semibold text-white">UGX Checkout</p>
            <p className="text-xs text-emerald-100/65 mt-1">Cash or Mobile Money</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 pt-1">
          <div className="relative h-36 rounded-2xl overflow-hidden border border-white/15">
            <img
              src="/assets/aistudio/student_2a06543a.jpg"
              alt="Kampala University student reviewing academic books"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
            <p className="absolute bottom-3 left-3 right-3 text-xs font-medium text-white">
              Academic Books & Guides
            </p>
          </div>

          <div className="relative h-36 rounded-2xl overflow-hidden border border-white/15">
            <img
              src="/assets/aistudio/vinka_4eca2692.jpg"
              alt="Kampala University campus community partnership celebration"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
            <p className="absolute bottom-3 left-3 right-3 text-xs font-medium text-white">
              KUJ Campus Community
            </p>
          </div>
        </div>
      </section>

      {/* Right Glassmorphism Auth Card */}
      <section className="lg:col-span-6">
        <div className="glass-panel rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-white">
                {mode === 'login' ? 'Welcome Back' : 'Create Student Account'}
              </h2>
              <p className="text-sm text-emerald-100/70 mt-1">
                {mode === 'login'
                  ? 'Sign in with your Email & Password to access your dashboards.'
                  : 'Register with your email and Kampala University student details.'}
              </p>
            </div>
            <span className="text-xs text-emerald-200/70 font-mono-tabular">
              {mode === 'login' ? 'EMAIL LOGIN' : 'REGISTER'}
            </span>
          </div>

          {feedback && (
            <div
              role="status"
              className={`flex items-start gap-2.5 p-3.5 rounded-xl text-sm border ${
                feedback.type === 'success'
                  ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                  : 'bg-red-500/15 border-red-400/35 text-red-200'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          {showReset ? (
            <form onSubmit={handleResetSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="resetEmail" className="block text-xs font-medium text-emerald-100/80">
                  Account Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-emerald-300/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="resetEmail"
                    type="email"
                    required
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="student@example.com"
                    className="w-full glass-input rounded-xl pl-10 pr-4 py-3 text-sm"
                  />
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 btn-primary-glass rounded-xl py-3 px-4 text-sm font-semibold cursor-pointer"
                >
                  {submitting ? 'Sending...' : 'Send Reset Link'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowReset(false)}
                  className="glass-surface rounded-xl py-3 px-4 text-sm text-emerald-100 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : mode === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="loginEmail" className="block text-xs font-medium text-emerald-100/80">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-emerald-300/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="loginEmail"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@example.com"
                    className="w-full glass-input rounded-xl pl-10 pr-4 py-3 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="loginPassword" className="block text-xs font-medium text-emerald-100/80">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setResetEmail(email);
                      setShowReset(true);
                    }}
                    className="inline-flex items-center gap-1 text-xs text-amber-300 hover:text-amber-200 cursor-pointer"
                  >
                    <KeyRound className="w-3 h-3" />
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-emerald-300/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="loginPassword"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full glass-input rounded-xl pl-10 pr-4 py-3 text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full btn-primary-glass rounded-xl py-3.5 px-5 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{submitting ? 'Signing in...' : 'Login to Your Account'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="regFullName" className="block text-xs font-medium text-emerald-100/80">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-emerald-300/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="regFullName"
                      type="text"
                      required
                      autoComplete="name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Enter your full name"
                      className="w-full glass-input rounded-xl pl-10 pr-4 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="regStudentId" className="block text-xs font-medium text-emerald-100/80">
                    Student ID / Reg No.
                  </label>
                  <div className="relative">
                    <Hash className="w-4 h-4 text-emerald-300/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="regStudentId"
                      type="text"
                      required
                      value={studentId}
                      onChange={(e) => setStudentId(e.target.value)}
                      placeholder="e.g. KU/2026/001"
                      className="w-full glass-input rounded-xl pl-10 pr-4 py-2.5 text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="regEmail" className="block text-xs font-medium text-emerald-100/80">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-emerald-300/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="regEmail"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="student@example.com"
                      className="w-full glass-input rounded-xl pl-10 pr-4 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="regPhone" className="block text-xs font-medium text-emerald-100/80">
                    Phone Number
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-emerald-300/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="regPhone"
                      type="tel"
                      required
                      autoComplete="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="07XXXXXXXX"
                      className="w-full glass-input rounded-xl pl-10 pr-4 py-2.5 text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="regPassword" className="block text-xs font-medium text-emerald-100/80">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-emerald-300/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="regPassword"
                      type="password"
                      required
                      minLength={6}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min. 6 characters"
                      className="w-full glass-input rounded-xl pl-10 pr-4 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="regConfirmPassword" className="block text-xs font-medium text-emerald-100/80">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-emerald-300/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="regConfirmPassword"
                      type="password"
                      required
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat password"
                      className="w-full glass-input rounded-xl pl-10 pr-4 py-2.5 text-sm"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full btn-primary-glass rounded-xl py-3.5 px-5 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{submitting ? 'Creating Account...' : 'Create Student Account'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {!showReset && (
            <>
              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-white/10" />
                <span className="shrink mx-4 text-xs text-emerald-100/55">Or continue with</span>
                <div className="flex-grow border-t border-white/10" />
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={handleGoogleSignIn}
                className="w-full glass-surface glass-surface-hover rounded-xl py-3 px-4 text-sm font-medium text-white inline-flex items-center justify-center gap-2.5 cursor-pointer"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.3 14.8c-.2-.8-.4-1.8-.4-2.8s.2-2 .4-2.8L1.6 6.4C.6 8.1 0 10 0 12s.6 3.9 1.6 5.6l3.7-2.8z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5L1.6 16.1C3.5 19.9 7.4 23 12 23z"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>

              <p className="text-center text-xs text-emerald-100/55">
                On Vercel or external hosts, Email &amp; Password works across all domains once enabled in Firebase Console.
              </p>

              <p className="text-center text-sm text-emerald-100/75">
                {mode === 'login' ? (
                  <>
                    New to the marketplace?{' '}
                    <button
                      type="button"
                      onClick={() => onNavigate('register')}
                      className="text-amber-300 font-semibold hover:text-amber-200 cursor-pointer"
                    >
                      Create an account
                    </button>
                  </>
                ) : (
                  <>
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => onNavigate('login')}
                      className="text-amber-300 font-semibold hover:text-amber-200 cursor-pointer"
                    >
                      Sign in here
                    </button>
                  </>
                )}
              </p>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
