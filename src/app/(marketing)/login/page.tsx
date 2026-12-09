'use client';

import React, { useState, useEffect, Suspense } from 'react';
// TODO: Re-enable SMS OTP when DLT/WhatsApp is active
// import { useRef } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertCircle, Users, Sparkles, Share2, Loader2 } from 'lucide-react';
// import { CheckCircle2, Clock } from 'lucide-react';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
// import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Logo } from '@/components/ui/logo';
// import { useToast } from '@/components/ui/toast';
// import { useAuth } from '@/context/auth-context';
// import { validateIndianMobileNumber } from '@/lib/phone';
// import { useWebOtp } from '@/hooks/use-web-otp';
// import { triggerCelebration } from '@/components/ui/celebration';
import { PageShellLoader } from '@/components/ui/page-shell-loader';

/* TODO: Re-enable SMS OTP when DLT/WhatsApp is active
interface ProfileCheckResult {
  exists: boolean;
  hasHostProfile: boolean;
  hostStatus: 'approved' | 'pending' | 'rejected' | 'none';
  hostDisplayName: string | null;
  hourlyRate: number | null;
  hasMemberProfile: boolean;
  memberName: string | null;
  coinBalance?: number;
  onboardingCompleted?: boolean;
  suggestedRole: 'host' | 'member';
}
*/

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get('next') || searchParams.get('redirect') || '/explore';
  const urlIntent = searchParams.get('intent') === 'host' ? 'host' : 'member';
  // const toast = useToast();
  // const { memberProfile, hostProfile, refreshSession } = useAuth();

  const [intent, setIntent] = useState<'member' | 'host'>(urlIntent);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showReferralInput, setShowReferralInput] = useState<boolean>(false);
  const [referralInput, setReferralInput] = useState<string>('');

  /* TODO: Re-enable SMS OTP state & refs when DLT/WhatsApp is active
  const [phone, setPhone] = useState('');
  const [step, setStep] = useState<'input' | 'code'>('input');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [resendCooldown, setResendCooldown] = useState<number>(60);
  const [canResend, setCanResend] = useState<boolean>(false);
  const inputRef0 = useRef<HTMLInputElement>(null);
  const inputRef1 = useRef<HTMLInputElement>(null);
  const inputRef2 = useRef<HTMLInputElement>(null);
  const inputRef3 = useRef<HTMLInputElement>(null);
  const inputRef4 = useRef<HTMLInputElement>(null);
  const inputRef5 = useRef<HTMLInputElement>(null);
  const inputRefs = [inputRef0, inputRef1, inputRef2, inputRef3, inputRef4, inputRef5];
  const [profileCheck, setProfileCheck] = useState<ProfileCheckResult | null>(null);
  const [checkingProfile, setCheckingProfile] = useState<boolean>(false);
  */

  // 1. Reactive synchronization with URL intent parameter and referral capture
  useEffect(() => {
    const oauthError = searchParams.get('oauth_error');
    const errorParam = oauthError || searchParams.get('error');
    if (errorParam) {
      if (oauthError) {
        setError(oauthError);
      } else if (errorParam === 'access_denied' || errorParam === 'google_cancelled') {
        setError('Google sign-in was cancelled. Please try again.');
      } else if (errorParam === 'state_expired' || errorParam === 'csrf_state_mismatch') {
        setError('Google sign-in session expired. Please try again.');
      } else {
        setError(`Google sign-in error: ${errorParam.replace(/_/g, ' ')}`);
      }
    }

    const urlRef = searchParams.get('ref') || (typeof window !== 'undefined' ? localStorage.getItem('companio_referral_code') : null);
    if (urlRef) {
      setReferralInput(urlRef);
      setShowReferralInput(true);
      if (typeof window !== 'undefined') {
        localStorage.setItem('companio_referral_code', urlRef);
      }
    }
    setIntent(urlIntent);
  }, [searchParams, urlIntent]);

  /* TODO: Re-enable SMS OTP cooldown, phone profile-check & handlers when DLT/WhatsApp is active
  // 2. 60-Second Cooldown Timer for Resend SMS
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (step === 'code') {
      setResendCooldown(60);
      setCanResend(false);
      interval = setInterval(() => {
        setResendCooldown((prev) => {
          if (prev <= 1) {
            if (interval) clearInterval(interval);
            setCanResend(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [step]);

  // 3. Debounced phone lookup for real-time role and account recognition
  useEffect(() => {
    const digits = phone.replace(/\D/g, '');
    if (digits.length === 10) {
      setCheckingProfile(true);
      const timer = setTimeout(() => {
        fetch(`/api/auth/profile-check?phone=%2B91${digits}`)
          .then((res) => res.json())
          .then((data) => {
            if (data.success) {
              setProfileCheck(data);
            }
          })
          .catch((err) => console.error('[PROFILE LOOKUP ERROR]:', err))
          .finally(() => setCheckingProfile(false));
      }, 300);
      return () => clearTimeout(timer);
    } else {
      setProfileCheck(null);
    }
  }, [phone]);
  */

  const handleIntentSwitch = (newIntent: 'member' | 'host') => {
    setIntent(newIntent);
    setError(null);
    const params = new URLSearchParams(searchParams.toString());
    params.set('intent', newIntent);
    router.replace(`/login?${params.toString()}`);
  };

  /* TODO: Re-enable SMS OTP handlers & WebOTP when DLT/WhatsApp is active
  const routePostAuth = (verifiedHostProfile?: any, verifiedMemberProfile?: any) => {
    const activeHost = verifiedHostProfile || hostProfile;
    const activeMember = verifiedMemberProfile || memberProfile;

    if (intent === 'host' || (activeHost && activeHost.verificationStatus === 'approved')) {
      if (activeHost && activeHost.verificationStatus === 'approved') {
        router.push('/companion/dashboard');
      } else if (activeHost && activeHost.verificationStatus === 'pending') {
        router.push('/become-a-companion/apply?status=pending');
      } else {
        router.push(`/become-a-companion/apply?phone=${encodeURIComponent(phone)}`);
      }
    } else {
      if (!activeMember?.onboardingCompleted) {
        router.push('/onboarding/member');
      } else {
        router.push(nextUrl && nextUrl !== '/login' ? nextUrl : '/explore');
      }
    }
  };

  const phoneValidation = validateIndianMobileNumber(phone);

  const handleSendCode = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setLoading(true);
    setError(null);

    const validation = validateIndianMobileNumber(phone);
    if (!validation.isValid) {
      const msg = validation.error || `Please enter a valid 10-digit Indian mobile number. You entered ${phone.length} digit${phone.length === 1 ? '' : 's'}.`;
      setError(msg);
      toast.error(msg, 'Mobile Number Incomplete');
      setLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/auth/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: validation.e164 }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        const msg = data.error || 'Unable to send SMS verification code. Please try again.';
        setError(msg);
        toast.error(msg, 'SMS Delivery Failed');
        return;
      }

      setStep('code');
      setOtpDigits(['', '', '', '', '', '']);
      setCode('');
      setResendCooldown(60);
      setCanResend(false);
      toast.success(`6-digit OTP sent via SMS to +91 ${validation.formatted}`, 'SMS Dispatched');
    } catch {
      const msg = 'Network error while dispatching SMS code. Please check your connection and try again.';
      setError(msg);
      toast.error(msg, 'Connection Error');
    } finally {
      setLoading(false);
    }
  };

  const executeVerify = async (cleanOtp: string) => {
    setLoading(true);
    setError(null);

    const cleanPhone = phone.replace(/[\s-]/g, '');
    const effectiveIdentifier = cleanPhone.startsWith('+91') ? cleanPhone : `+91${cleanPhone}`;

    const savedRef = typeof window !== 'undefined' ? localStorage.getItem('companio_referral_code') : null;
    const urlRef = searchParams.get('ref');
    const referralCode = referralInput.trim() || urlRef || savedRef || undefined;

    try {
      const res = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: effectiveIdentifier,
          code: cleanOtp,
          intent,
          ref: referralCode,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        const errorMsg = data.error || 'Invalid code entered. Please try again.';
        setError(errorMsg);
        toast.error(errorMsg, 'Verification Failed');
        setLoading(false);
        return;
      }

      await refreshSession();
      triggerCelebration('Signed In! Wallet & Profile Ready', 'register');
      toast.success('Welcome back to Meetzy Club! Redirecting...', 'Verified');
      // Directly and automatically redirect into app without manual clicks
      routePostAuth(data.hostProfile, data.memberProfile);
    } catch {
      setError('Verification failed. Please check your connection.');
      toast.error('Verification failed. Please check your connection.', 'Error');
    } finally {
      setLoading(false);
    }
  };

  useWebOtp({
    enabled: step === 'code' && !loading,
    onCode: (autoCode) => {
      const digits = autoCode.split('');
      setOtpDigits([
        digits[0] || '',
        digits[1] || '',
        digits[2] || '',
        digits[3] || '',
        digits[4] || '',
        digits[5] || '',
      ]);
      setCode(autoCode);
      executeVerify(autoCode);
    },
  });

  const handleDigitChange = (index: number, val: string) => {
    const clean = val.replace(/\D/g, '');
    if (!clean) {
      const next = [...otpDigits];
      next[index] = '';
      setOtpDigits(next);
      setCode(next.join(''));
      return;
    }

    if (clean.length > 1) {
      const digitsArr = clean.slice(0, 6).split('');
      const next = [...otpDigits];
      digitsArr.forEach((d, i) => {
        if (index + i < 6) next[index + i] = d;
      });
      setOtpDigits(next);
      const joined = next.join('');
      setCode(joined);
      const targetFocus = Math.min(index + digitsArr.length, 5);
      inputRefs[targetFocus]?.current?.focus();
      if (joined.length === 6) {
        executeVerify(joined);
      }
      return;
    }

    const next = [...otpDigits];
    next[index] = clean;
    setOtpDigits(next);
    const joined = next.join('');
    setCode(joined);
    setError(null);

    // Auto-advance focus to next digit box
    if (index < 5 && clean) {
      inputRefs[index + 1]?.current?.focus();
    }

    // Auto-submit immediately on 6th digit
    if (joined.length === 6) {
      executeVerify(joined);
    }
  };

  const handleDigitKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      inputRefs[index - 1]?.current?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    const next = ['', '', '', '', '', ''];
    pasted.split('').forEach((d, i) => {
      next[i] = d;
    });
    setOtpDigits(next);
    setCode(pasted);
    const focusIdx = Math.min(pasted.length, 5);
    inputRefs[focusIdx]?.current?.focus();
    if (pasted.length === 6) {
      executeVerify(pasted);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanOtp = otpDigits.join('').trim();
    if (cleanOtp.length < 6) {
      setError('Please enter all 6 digits received via SMS.');
      return;
    }
    await executeVerify(cleanOtp);
  };
  */

  return (
    <div className="min-h-screen flex flex-col bg-paper">
      <Navbar />

      <main className="flex-1 flex items-center justify-center py-12 px-4 sm:px-6">
        <div className="w-full max-w-md rounded-3xl border-brutal bg-white p-8 sm:p-10 shadow-brutal-lg space-y-6">
          <div className="text-center space-y-3">
            <Logo size="md" className="mx-auto" />
            <div className="inline-flex">
              <Badge variant="lime" size="sm">
                Google Verified Auth
              </Badge>
            </div>
            <h1 className="font-display text-2xl font-black text-ink">
              Welcome to Meetzy Club
            </h1>
            <p className="font-body text-xs sm:text-sm text-ink-soft">
              Sign in instantly with your Google account to explore, book meetups, or manage your host profile.
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border-2 border-danger bg-danger/10 p-3.5 text-xs font-bold text-danger animate-in fade-in">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Interactive Role / Intent Switcher */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl border-2 border-ink bg-paper shadow-brutal-sm">
            <button
              type="button"
              onClick={() => handleIntentSwitch('member')}
              className={`flex flex-col items-center justify-center py-2.5 px-3 rounded-xl transition-all cursor-pointer ${
                intent === 'member'
                  ? 'bg-ink text-paper shadow-brutal-sm'
                  : 'bg-transparent text-ink hover:bg-black/5'
              }`}
            >
              <div className="flex items-center gap-1.5 font-display text-xs font-black">
                <Users className="h-3.5 w-3.5" />
                <span>Find Company</span>
              </div>
              <span className={`text-[10px] font-bold ${intent === 'member' ? 'text-paper-deep' : 'text-ink-muted'}`}>
                Book Meetups
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleIntentSwitch('host')}
              className={`flex flex-col items-center justify-center py-2.5 px-3 rounded-xl transition-all cursor-pointer ${
                intent === 'host'
                  ? 'bg-sunny text-ink shadow-brutal-sm border border-ink'
                  : 'bg-transparent text-ink hover:bg-black/5'
              }`}
            >
              <div className="flex items-center gap-1.5 font-display text-xs font-black">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Become a Host</span>
              </div>
              <span className={`text-[10px] font-bold ${intent === 'host' ? 'text-ink' : 'text-ink-muted'}`}>
                Earn ₹499-1,299/hr
              </span>
            </button>
          </div>

          {/* Welcome Perk Banner */}
          <div className="flex items-center justify-between gap-2 bg-[#E8DEFF] p-3 rounded-2xl border-2 border-ink shadow-brutal-xs">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-ink shrink-0" />
              <div>
                <span className="font-display font-black text-xs text-ink block leading-tight">
                  {intent === 'host' ? 'Apply in Minutes as a Host' : 'Instant Verified Account'}
                </span>
                <span className="text-[10px] font-bold text-ink-soft">
                  {intent === 'host'
                    ? 'Continue with Google to open your Host application cleanly.'
                    : 'Get 50 Welcome Chat Coins automatically on new Google signup!'}
                </span>
              </div>
            </div>
            <Badge variant="sunny" size="sm">
              {intent === 'host' ? 'Host Studio' : '+50 Chat Coins'}
            </Badge>
          </div>

          <div className="space-y-4">
            {/* Optional Referral Code Input */}
            <div className="pt-0.5">
              {!showReferralInput && !referralInput ? (
                <button
                  type="button"
                  onClick={() => setShowReferralInput(true)}
                  className="text-xs font-bold text-ink-muted hover:text-ink underline flex items-center gap-1.5 cursor-pointer"
                >
                  <Share2 className="h-3 w-3" />
                  <span>Have a referral code?</span>
                </button>
              ) : (
                <div className="space-y-1.5 p-3 rounded-2xl border-2 border-ink bg-paper/60 shadow-brutal-xs">
                  <div className="flex items-center justify-between">
                    <label className="block font-display text-[11px] font-black uppercase text-ink">
                      Referral Code (Optional)
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setShowReferralInput(false);
                        setReferralInput('');
                      }}
                      className="text-[10px] font-bold text-ink-muted hover:text-ink cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                  <input
                    type="text"
                    maxLength={10}
                    value={referralInput}
                    onChange={(e) => setReferralInput(e.target.value.toUpperCase().trim())}
                    placeholder="e.g. HLTCC8QF"
                    className="w-full rounded-xl border-2 border-ink bg-white px-3 py-2 font-mono text-xs font-black text-ink uppercase focus:outline-none focus:shadow-brutal-xs"
                  />
                  <span className="text-[10px] font-bold text-ink-soft block leading-tight">
                    Enter a friend&apos;s code to connect accounts. They earn 50 chat coins once you complete your first meetup!
                  </span>
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={googleLoading}
              onClick={() => {
                setGoogleLoading(true);
                const refParam = referralInput ? `&ref=${encodeURIComponent(referralInput)}` : '';
                window.location.href = `/api/auth/google?intent=${intent}&next=${encodeURIComponent(nextUrl)}${refParam}`;
              }}
              className={`w-full flex items-center justify-center gap-3 py-3.5 px-4 rounded-2xl border-2 border-ink font-display text-sm font-black text-ink shadow-brutal hover:shadow-brutal-sm active:translate-x-0.5 active:translate-y-0.5 transition-all cursor-pointer disabled:opacity-75 disabled:cursor-wait ${
                intent === 'host'
                  ? 'bg-sunny hover:bg-lime'
                  : 'bg-[#D4F7A5] hover:bg-lime'
              }`}
            >
              {googleLoading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin text-ink shrink-0" />
                  <span>Connecting to Google...</span>
                </>
              ) : (
                <>
                  <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  <span>
                    {intent === 'host'
                      ? 'Continue with Google to Apply →'
                      : 'Continue with Google →'}
                  </span>
                </>
              )}
            </button>
          </div>

          {/* TODO: Re-enable SMS OTP UI form & 6-digit verification step when DLT/WhatsApp is active */}

          <div className="pt-2 text-center text-[11px] text-ink-muted leading-relaxed border-t border-ink/10">
            By proceeding, you agree to our{' '}
            <Link href="/terms" className="font-bold underline hover:text-ink">
              Terms of Service
            </Link>{' '}
            and{' '}
            <Link href="/safety" className="font-bold underline hover:text-ink">
              Platonic Guidelines
            </Link>
            .
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex flex-col bg-paper">
          <Navbar />
          <PageShellLoader label="Loading Meetzy.club authentication..." />
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
