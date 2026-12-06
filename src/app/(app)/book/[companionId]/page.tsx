'use client';

import React, { Suspense, useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ShieldCheck,
  MapPin,
  ArrowLeft,
  Calendar,
  Clock,
  CheckCircle2,
  Lock,
  Sparkles,
  ArrowRight,
  Sun,
  Sunset,
  Sunrise,
  Check,
  X,
  Loader2,
  CreditCard,
} from 'lucide-react';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/toast';
import { ActivityIcon } from '@/components/ui/activity-icon';
import { HostAvatar } from '@/components/ui/host-avatar';
import { ACTIVITIES } from '@/lib/data/activities';
import { getQuickVenuesForCityAndActivity, getCityDisplayLabel } from '@/lib/data/venues';
import { calculatePrice, formatRupees } from '@/lib/utils';
import { Companion, ActivityCategory } from '@/lib/types';
import { createBookingAction } from '@/app/actions/booking';
import { useAuth } from '@/context/auth-context';
import { openRazorpayCheckout } from '@/lib/payments/razorpay';
import { triggerCelebration } from '@/components/ui/celebration';
import { OpenLocationInput } from '@/components/ui/open-location-input';
import { PageShellLoader } from '@/components/ui/page-shell-loader';
import { AnimatePresence, motion } from 'framer-motion';
import { RivePlayer } from '@/components/ui/rive-player';
import { ANIME_POP_SPRING, CLOSURE_TRANSITION, REVEAL_TRANSITION } from '@/lib/motion';

interface BookPageProps {
  params: { companionId: string };
}

interface BookingDateOption {
  label: string;
  dateStr: string;
  iso: string;
}

function buildIstDates(): BookingDateOption[] {
  const list: BookingDateOption[] = [];
  const now = new Date();
  for (let i = 0; i < 7; i++) {
    const d = new Date(now.getTime() + i * 86400000);
    const dayName =
      i === 0
        ? 'Today'
        : i === 1
        ? 'Tomorrow'
        : d.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'Asia/Kolkata' });
    const dateStr = d.toLocaleDateString('en-US', {
      day: 'numeric',
      month: 'short',
      timeZone: 'Asia/Kolkata',
    });
    const iso = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(d);
    list.push({ label: dayName, dateStr, iso });
  }
  return list;
}

function BookingLoadingView() {
  return (
    <div className="min-h-screen bg-paper flex flex-col text-ink">
      <Navbar />
      <PageShellLoader variant="booking" label="Preparing meetup booking..." />
    </div>
  );
}

export default function BookPage({ params }: BookPageProps) {
  return (
    <Suspense fallback={<BookingLoadingView />}>
      <BookPageContent companionId={params.companionId} />
    </Suspense>
  );
}

function BookPageContent({ companionId }: { companionId: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();
  const { user, memberProfile, isAuthenticated, refreshSession } = useAuth();

  const [step, setStep] = useState<1 | 2>(1);
  const [companion, setCompanion] = useState<Companion | null>(null);
  const [loadingCompanion, setLoadingCompanion] = useState<boolean>(true);

  const [selectedActivity, setSelectedActivity] = useState<ActivityCategory>('coffee-chat');
  const [availableDates, setAvailableDates] = useState<BookingDateOption[]>([]);
  const [selectedDateIso, setSelectedDateIso] = useState<string>('');

  const [selectedTimeSlot, setSelectedTimeSlot] = useState<'morning' | 'afternoon' | 'evening'>('afternoon');
  const [duration, setDuration] = useState<number>(1);
  const [meetingPlace, setMeetingPlace] = useState<string>('');

  const [memberName, setMemberName] = useState<string>('');
  const [memberPhone, setMemberPhone] = useState<string>('');
  const [agreedPlatonic, setAgreedPlatonic] = useState<boolean>(true);

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [bookingSuccess, setBookingSuccess] = useState<boolean>(false);
  const [confirmedBookingId, setConfirmedBookingId] = useState<string>('');
  const [startCode, setStartCode] = useState<string>('');

  useEffect(() => {
    const dates = buildIstDates();
    setAvailableDates(dates);
    setSelectedDateIso((prev) => prev || dates[0]?.iso || '');

    const hoursParam = Number(searchParams.get('hours'));
    if (Number.isFinite(hoursParam) && hoursParam >= 1 && hoursParam <= 6) {
      setDuration(Math.round(hoursParam));
    }
  }, [searchParams]);

  useEffect(() => {
    setLoadingCompanion(true);
    fetch(`/api/companions/${companionId}`, { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.companion) {
          const host: Companion = data.companion;
          setCompanion(host);
          const paramAct = searchParams.get('activity') as ActivityCategory | null;
          const initialAct =
            paramAct && ACTIVITIES.some((a) => a.slug === paramAct)
              ? paramAct
              : host.activities?.[0] || 'coffee-chat';
          setSelectedActivity(initialAct);
          const suggested = getQuickVenuesForCityAndActivity(host.city, initialAct);
          setMeetingPlace((prev) => prev || suggested[0] || '');
        }
      })
      .catch((err) => console.error('Failed to load companion details:', err))
      .finally(() => setLoadingCompanion(false));
  }, [companionId, searchParams]);

  useEffect(() => {
    if (user || memberProfile) {
      if (memberProfile?.fullName && memberProfile.fullName !== 'Meetzy Club Member') {
        setMemberName(memberProfile.fullName);
      } else if (user?.name && user.name !== 'Member') {
        setMemberName(user.name);
      }
      const knownPhone = user?.phone || memberProfile?.phone || '';
      if (knownPhone) {
        setMemberPhone(knownPhone.replace(/\D/g, '').slice(-10));
      }
    }
  }, [user, memberProfile]);

  const cityDisplayName = getCityDisplayLabel(companion?.city);
  const selectedActivityMeta = ACTIVITIES.find((a) => a.slug === selectedActivity) || ACTIVITIES[3];
  const quickVenues = useMemo(
    () => getQuickVenuesForCityAndActivity(companion?.city, selectedActivity),
    [companion?.city, selectedActivity]
  );

  const orderedActivities = useMemo(() => {
    const hostActs = new Set(companion?.activities || []);
    return [...ACTIVITIES].sort((a, b) => Number(hostActs.has(b.slug)) - Number(hostActs.has(a.slug)));
  }, [companion?.activities]);

  const activeDateObj =
    availableDates.find((d) => d.iso === selectedDateIso) ||
    availableDates[0] || { label: 'Today', dateStr: '', iso: selectedDateIso };

  const timeSlotMap = {
    morning: { label: 'Morning', hours: '7–10 AM', icon: Sunrise },
    afternoon: { label: 'Afternoon', hours: '12–3 PM', icon: Sun },
    evening: { label: 'Evening', hours: '5–8 PM', icon: Sunset },
  };

  const selectedTimeLabel = `${timeSlotMap[selectedTimeSlot].label} (${timeSlotMap[selectedTimeSlot].hours})`;
  const price = calculatePrice(companion?.hourlyRate ?? 0, duration);

  const handleNextStep = () => {
    if (!meetingPlace.trim() || meetingPlace.trim().length < 3) {
      toast.error('Pick or type a public meeting spot to continue.', 'Spot Required');
      return;
    }
    setStep(2);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const handlePrevStep = () => {
    if (step > 1) {
      setStep(1);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined' && !loadingCompanion) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [loadingCompanion, step, bookingSuccess]);

  const handleFinalBookingAndPayment = async () => {
    if (!companion) return;
    if (!isAuthenticated) {
      toast.error('Please verify your mobile number via SMS OTP before booking.', 'Sign In Required');
      router.push(`/login?intent=member&next=${encodeURIComponent(`/book/${companionId}`)}`);
      return;
    }
    if (!memberName.trim() || memberName.trim().length < 2) {
      toast.error('Please provide your name so your companion knows who they are meeting.', 'Name Required');
      return;
    }
    const cleanPhone = memberPhone.replace(/\D/g, '').slice(-10);
    if (cleanPhone.length !== 10) {
      toast.error('Please enter a valid 10-digit Indian phone number.', 'Phone Required');
      return;
    }
    if (!agreedPlatonic) {
      toast.error('You must agree to the strictly platonic public rules to proceed.', 'Agreement Required');
      return;
    }

    setIsSubmitting(true);
    try {
      // Meetup escrow requires real INR via Razorpay (never bonus/chat coins)
      const orderRes = await fetch('/api/payments/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companionId: companion.id,
          hourlyRate: companion.hourlyRate,
          durationHours: duration,
        }),
      });

      const orderData = await orderRes.json();
      if (!orderRes.ok || !orderData.success) {
        throw new Error(orderData.error || 'Failed to initialize payment gateway.');
      }

      const orderAmountPaise = Number(orderData.amount || orderData.amountPaise) || Math.round(price.totalPayable * 100);
      const rzpOrderId = String(orderData.orderId || '');

      const checkoutKey = orderData.keyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '';
      if (!checkoutKey) {
        throw new Error('Payment gateway key is not configured.');
      }

      await openRazorpayCheckout({
        key: checkoutKey,
        amount: orderAmountPaise,
        currency: orderData.currency || 'INR',
        name: 'Meetzy Club',
        description: `${companion.name} · ${duration} Hour Meetup`,
        order_id: rzpOrderId,
        prefill: {
          name: memberName.trim(),
          contact: `+91${cleanPhone}`,
        },
        theme: {
          color: '#101828',
        },
        handler: async (response) => {
          try {
            const bookingRes = await createBookingAction({
              companionId: companion.id,
              memberId: user?.id,
              memberName: memberName.trim(),
              memberPhone: `+91 ${cleanPhone}`,
              activitySlug: selectedActivity,
              date: selectedDateIso,
              startTime: selectedTimeLabel,
              durationHours: duration,
              meetingPoint: meetingPlace.trim(),
              hourlyRate: companion.hourlyRate,
              paymentMethod: 'RAZORPAY',
              razorpayPaymentId: response.razorpay_payment_id,
              razorpayOrderId: response.razorpay_order_id || orderData.orderId,
              razorpaySignature: response.razorpay_signature,
            });

            if (bookingRes.success && bookingRes.startCode) {
              setStartCode(bookingRes.startCode);
              setConfirmedBookingId(bookingRes.bookingId || '');
              setBookingSuccess(true);
              triggerCelebration('Meetup Requested! Escrow Protected', 'meetup');
              toast.success(
                `Payment verified (${response.razorpay_payment_id}). Locked in Safe Escrow!`,
                'Booking Confirmed'
              );
              if (refreshSession) await refreshSession();
            } else {
              toast.error(bookingRes.error || 'Failed to store booking record.', 'Error');
            }
          } catch {
            toast.error('Error confirming meetup payment.', 'Error');
          } finally {
            setIsSubmitting(false);
          }
        },
        modal: {
          ondismiss: () => {
            setIsSubmitting(false);
          },
        },
      });
    } catch (err: any) {
      toast.error(err.message || 'Payment initiation failed.', 'Error');
      setIsSubmitting(false);
    }
  };

  if (loadingCompanion) {
    return (
      <div className="min-h-screen bg-paper flex flex-col text-ink">
        <Navbar />
        <PageShellLoader variant="booking" label="Loading host booking details..." />
      </div>
    );
  }

  if (!companion) {
    return (
      <div className="min-h-screen bg-paper flex flex-col justify-between text-ink">
        <Navbar />
        <main className="flex-1 min-h-[75dvh] flex items-center justify-center p-6">
          <div className="rounded-3xl border-3 border-ink bg-white p-8 shadow-brutal text-center space-y-4 max-w-md w-full">
            <h1 className="font-display text-2xl font-black text-ink">Host Profile Unavailable</h1>
            <p className="text-xs font-bold text-ink-soft">
              We could not find this host profile. Browse open verified hosts to continue.
            </p>
            <Link
              href="/explore"
              className="inline-flex items-center gap-2 rounded-xl border-2 border-ink bg-lime px-5 py-2.5 font-display text-xs font-black text-ink shadow-brutal-xs"
            >
              <span>Back to Explore</span>
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  // SUCCESS SCREEN
  if (bookingSuccess) {
    return (
      <div className="min-h-screen bg-paper flex flex-col justify-between text-ink">
        <Navbar />
        <main className="flex-1 py-12 px-4 max-w-xl mx-auto w-full">
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0, transition: ANIME_POP_SPRING }}
            className="rounded-3xl border-3 border-ink bg-white p-6 sm:p-8 shadow-brutal-lg space-y-6 text-center"
          >
            <div className="mx-auto flex h-36 w-36 sm:h-44 sm:w-44 md:h-48 md:w-48 items-center justify-center overflow-visible bg-transparent">
              <RivePlayer
                src="/rive/cloud-mascot.riv"
                className="h-full w-full"
                fallback={<CheckCircle2 className="h-12 w-12 text-ink" />}
              />
            </div>

            <div className="space-y-2">
              <h1 className="font-display text-2xl sm:text-3xl font-black text-ink">
                Meetup Requested!
              </h1>
              <p className="text-xs sm:text-sm font-bold text-ink-muted">
                Your payment is held in 100% safe escrow. {companion.name} has been notified to accept.
              </p>
            </div>

            {/* Meetup Start PIN */}
            <div className="rounded-2xl border-2 border-ink bg-sunny p-4 space-y-1">
              <span className="text-[11px] font-black uppercase tracking-wider text-ink/70">
                Secret Meetup Start Code
              </span>
              <div className="font-mono text-3xl font-black tracking-widest text-ink">
                {startCode}
              </div>
              <p className="text-[11px] font-bold text-ink-soft">
                Only share this 4-digit code in-person when you meet at the public venue.
              </p>
            </div>

            {/* Summary Details */}
            <div className="rounded-2xl border-2 border-ink bg-paper p-4 space-y-2 text-left text-xs font-bold text-ink-soft">
              <div className="flex justify-between">
                <span>Companion:</span>
                <span className="text-ink font-black">{companion.name}</span>
              </div>
              <div className="flex justify-between">
                <span>Date &amp; Time:</span>
                <span className="text-ink font-black">{activeDateObj.label}, {activeDateObj.dateStr} · {selectedTimeLabel}</span>
              </div>
              <div className="flex justify-between">
                <span>Place:</span>
                <span className="text-ink font-black">{meetingPlace}</span>
              </div>
              <div className="flex justify-between border-t border-ink/20 pt-2 font-display text-sm">
                <span className="text-ink font-black">Escrow Total:</span>
                <span className="text-ink font-black">₹{price.totalPayable}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <Link
                href="/bookings"
                className="w-full flex items-center justify-center rounded-xl border-2 border-ink bg-lime py-3 font-display text-xs font-black text-ink shadow-brutal-sm hover:bg-sunny transition"
              >
                <span>View in My Meetups</span>
              </Link>
              <Link
                href={`/chat`}
                className="w-full flex items-center justify-center rounded-xl border-2 border-ink bg-ink py-3 font-display text-xs font-black text-white shadow-brutal-sm hover:bg-black transition"
              >
                <span>Go to Messages</span>
              </Link>
            </div>
          </motion.div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FBFCFF] flex flex-col justify-between text-ink">
      {/* Top Persistent Header */}
      <header className="border-b-2 border-ink bg-white px-4 py-3 sticky top-0 z-30">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <Link
            href={`/companions/${companion.id}`}
            className="flex items-center gap-1.5 text-xs font-bold text-ink-muted hover:text-ink transition"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">{companion.name}'s profile</span>
            <span className="sm:hidden">Back</span>
          </Link>

          <Link href="/" className="font-display text-lg font-black tracking-tight text-ink">
            Meetzy<span className="text-pink-600">Club</span>
          </Link>

          <Link
            href="/explore"
            className="flex items-center gap-1 text-xs font-bold text-ink-muted hover:text-ink transition"
          >
            <span>Exit to explore</span>
            <X className="h-4 w-4" />
          </Link>
        </div>
      </header>

      <main className="flex-1 py-4 sm:py-6 px-3.5 sm:px-6 max-w-xl mx-auto w-full">
        {/* Compact Companion & 2-Step Bar */}
        <div className="flex items-center justify-between gap-3 mb-4 pb-3 border-b-2 border-ink/10">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative h-9 w-9 rounded-full overflow-hidden border-2 border-ink shrink-0">
              <HostAvatar
                name={companion.name}
                avatarUrl={companion.avatarUrl}
                gender={companion.gender}
                size="sm"
                sizes="36px"
              />
            </div>
            <div className="min-w-0">
              <p className="font-display text-sm font-black text-ink truncate">
                {companion.name} · ₹{companion.hourlyRate}/hr
              </p>
              <p className="text-[11px] font-bold text-ink-muted truncate">
                {companion.area}, {cityDisplayName}
              </p>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1 shrink-0">
            <div className="flex items-center gap-1.5">
              {[1, 2].map((s) => (
                <div
                  key={s}
                  className={`h-2 rounded-full transition-all ${
                    s === step
                      ? 'w-7 bg-ink'
                      : s < step
                      ? 'w-3 bg-lime border border-ink'
                      : 'w-3 bg-paper-deep border border-ink/40'
                  }`}
                />
              ))}
            </div>
            <span className="text-[10px] font-black uppercase tracking-wider text-ink-muted">
              Step {step} of 2 · {step === 1 ? 'Plan' : 'Confirm'}
            </span>
          </div>
        </div>

        {/* STEP 1 & STEP 2 WITH SMOOTH ENTRANCE & CLOSURE */}
        <AnimatePresence mode="wait" initial={false}>
        {step === 1 && (
          <motion.div
            key="book-step-1"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0, transition: REVEAL_TRANSITION }}
            exit={{ opacity: 0, y: -10, transition: CLOSURE_TRANSITION }}
            className="space-y-4"
          >
            {/* Activity */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-black uppercase tracking-wider text-ink">
                Activity (Platonic · Public Spot)
              </label>
              <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                {orderedActivities.map((act) => {
                  const isSelected = selectedActivity === act.slug;
                  return (
                    <button
                      key={act.slug}
                      type="button"
                      onClick={() => {
                        if (selectedActivity !== act.slug) {
                          setSelectedActivity(act.slug);
                          const nextVenues = getQuickVenuesForCityAndActivity(companion?.city, act.slug);
                          setMeetingPlace(nextVenues[0] || '');
                        }
                      }}
                      className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border-2 border-ink px-3 py-1.5 text-xs font-black transition cursor-pointer ${
                        isSelected
                          ? 'bg-ink text-white shadow-brutal-xs'
                          : 'bg-white hover:bg-paper text-ink'
                      }`}
                    >
                      <ActivityIcon slug={act.slug} size="xs" />
                      <span>{act.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Date */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-black uppercase tracking-wider text-ink">
                Day
              </label>
              <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                {availableDates.map((d) => {
                  const isSelected = selectedDateIso === d.iso;
                  return (
                    <button
                      key={d.iso}
                      type="button"
                      onClick={() => setSelectedDateIso(d.iso)}
                      className={`shrink-0 rounded-xl border-2 border-ink px-3 py-2 text-left transition cursor-pointer ${
                        isSelected
                          ? 'bg-ink text-white shadow-brutal-xs'
                          : 'bg-white hover:bg-paper text-ink'
                      }`}
                    >
                      <span className="block text-[10px] font-black uppercase opacity-80 leading-none">
                        {d.label}
                      </span>
                      <span className="block font-display text-xs font-black pt-0.5 leading-tight">
                        {d.dateStr}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Time Slot + Duration */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-[11px] font-black uppercase tracking-wider text-ink">
                  Time Window
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['morning', 'afternoon', 'evening'] as const).map((slotKey) => {
                    const isSelected = selectedTimeSlot === slotKey;
                    const slot = timeSlotMap[slotKey];
                    const SlotIcon = slot.icon;
                    return (
                      <button
                        key={slotKey}
                        type="button"
                        onClick={() => setSelectedTimeSlot(slotKey)}
                        className={`rounded-xl border-2 border-ink py-2 px-1 text-center transition cursor-pointer flex flex-col items-center gap-0.5 ${
                          isSelected
                            ? 'bg-ink text-white shadow-brutal-xs'
                            : 'bg-white hover:bg-paper text-ink'
                        }`}
                      >
                        <SlotIcon className="h-3.5 w-3.5" />
                        <span className="font-display text-[11px] font-black leading-none">
                          {slot.label}
                        </span>
                        <span className="text-[9px] font-bold opacity-80 leading-none">
                          {slot.hours}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-black uppercase tracking-wider text-ink">
                    Duration
                  </label>
                  <span className="text-[11px] font-black text-emerald-700">
                    ₹{price.totalPayable} total
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {[1, 2, 3].map((hrs) => {
                    const isSelected = duration === hrs;
                    return (
                      <button
                        key={hrs}
                        type="button"
                        onClick={() => setDuration(hrs)}
                        className={`rounded-xl border-2 border-ink py-2.5 font-display text-xs font-black cursor-pointer transition ${
                          isSelected
                            ? 'bg-lime text-ink shadow-brutal-xs'
                            : 'bg-white hover:bg-paper text-ink'
                        }`}
                      >
                        {hrs} {hrs === 1 ? 'Hr' : 'Hrs'}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Public Meeting Place */}
            <div className="space-y-2 rounded-2xl border-2 border-ink bg-white p-3.5 shadow-brutal-xs">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-black uppercase tracking-wider text-ink">
                  Public Spot in {cityDisplayName}
                </label>
                <span className="text-[10px] font-bold text-ink-muted">Tap or type</span>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                {quickVenues.map((v) => {
                  const isSelected = meetingPlace === v;
                  return (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setMeetingPlace(v)}
                      className={`shrink-0 px-2.5 py-1 rounded-lg border-2 border-ink text-[11px] font-bold transition cursor-pointer ${
                        isSelected
                          ? 'bg-ink text-white'
                          : 'bg-paper hover:bg-paper-deep text-ink'
                      }`}
                    >
                      {v}
                    </button>
                  );
                })}
              </div>

              <OpenLocationInput
                mode="place"
                cityContext={cityDisplayName === 'your city' ? '' : cityDisplayName}
                value={meetingPlace}
                onChange={(val) => setMeetingPlace(val)}
                showLeadingIcon
                placeholder={`Search or type cafe, mall, park in ${cityDisplayName}`}
                inputClassName="w-full rounded-xl border-2 border-ink bg-paper py-2 font-display text-xs font-bold text-ink focus:outline-none focus:bg-white"
              />
            </div>

            <button
              type="button"
              onClick={handleNextStep}
              disabled={meetingPlace.trim().length < 3}
              className="w-full flex items-center justify-between rounded-2xl border-3 border-ink bg-ink text-white px-5 py-3.5 font-display text-sm font-black shadow-brutal hover:bg-black transition btn-press cursor-pointer disabled:opacity-45"
            >
              <span>Review Booking</span>
              <span className="inline-flex items-center gap-1.5 text-lime">
                ₹{price.totalPayable} <ArrowRight className="h-4 w-4" />
              </span>
            </button>
          </motion.div>
        )}

        {/* STEP 2: REVIEW & ESCROW PAYMENT */}
        {step === 2 && (
          <motion.div
            key="book-step-2"
            initial={{ opacity: 0, y: 14, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: REVEAL_TRANSITION }}
            exit={{ opacity: 0, y: -10, transition: CLOSURE_TRANSITION }}
            className="space-y-4"
          >
            {/* Compact Meetup Summary Card */}
            <div className="rounded-2xl border-3 border-ink bg-white p-4 shadow-brutal space-y-3">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="block text-[10px] font-black uppercase text-ink-muted">Activity</span>
                  <span className="font-display font-black text-ink capitalize">
                    {selectedActivity.replace(/-/g, ' ')} · {duration}h
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] font-black uppercase text-ink-muted">When</span>
                  <span className="font-display font-black text-ink">
                    {activeDateObj.label}, {activeDateObj.dateStr}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] font-black uppercase text-ink-muted">Slot</span>
                  <span className="font-display font-black text-ink">{selectedTimeLabel}</span>
                </div>
                <div>
                  <span className="block text-[10px] font-black uppercase text-ink-muted">Public Spot</span>
                  <span className="font-display font-black text-ink truncate block">{meetingPlace}</span>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border-2 border-ink bg-paper px-3.5 py-2.5">
                <div>
                  <span className="text-xs font-black text-ink block">Total payable today</span>
                  <span className="text-[10px] font-bold text-ink-muted">
                    {duration} hr{duration > 1 ? 's' : ''} · incl. GST &amp; Escrow
                  </span>
                </div>
                <span className="font-display text-xl font-black text-ink">₹{price.totalPayable}</span>
              </div>
            </div>

            {/* Member Details + Platonic Pledge */}
            <div className="rounded-2xl border-2 border-ink bg-white p-4 space-y-3">
              <span className="text-[11px] font-black uppercase tracking-wider text-ink block">
                Your Contact for Host Check-In
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={memberName}
                  onChange={(e) => setMemberName(e.target.value)}
                  placeholder="Your Name"
                  className="rounded-xl border-2 border-ink bg-paper px-3 py-2 font-display text-xs font-bold text-ink focus:outline-none focus:bg-white"
                />
                <input
                  type="tel"
                  maxLength={10}
                  readOnly={Boolean(isAuthenticated && (user?.phone || memberProfile?.phone))}
                  value={memberPhone}
                  onChange={(e) => {
                    if (isAuthenticated && (user?.phone || memberProfile?.phone)) return;
                    setMemberPhone(e.target.value.replace(/\D/g, ''));
                  }}
                  placeholder="10-digit Mobile (+91)"
                  className={`rounded-xl border-2 border-ink px-3 py-2 font-mono text-xs font-bold text-ink focus:outline-none ${
                    isAuthenticated && (user?.phone || memberProfile?.phone)
                      ? 'bg-paper-deep/60 cursor-not-allowed'
                      : 'bg-paper focus:bg-white'
                  }`}
                />
              </div>

              <label htmlFor="review-platonic" className="flex items-start gap-2 pt-0.5 cursor-pointer">
                <input
                  id="review-platonic"
                  type="checkbox"
                  checked={agreedPlatonic}
                  onChange={(e) => setAgreedPlatonic(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-2 border-ink text-ink focus:ring-0 cursor-pointer"
                />
                <span className="text-xs font-bold text-ink-soft">
                  I agree to keep this meetup strictly platonic at the chosen public spot.
                </span>
              </label>
            </div>

            {/* Compact Escrow Note */}
            <div className="flex items-start gap-2 rounded-xl border border-ink/25 bg-paper px-3.5 py-2.5 text-[11px] font-semibold text-ink-soft">
              <ShieldCheck className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
              <span>
                Held safely in Razorpay Escrow until you check in. If declined or cancelled beforehand, 75% refunds automatically to your UPI/card.
              </span>
            </div>

            {(() => {
              const isNameValid = Boolean(memberName && memberName.trim().length >= 2);
              const isPhoneValid = memberPhone.replace(/\D/g, '').length === 10;
              const isPlatonicValid = Boolean(agreedPlatonic);
              const isFormValid = isNameValid && isPhoneValid && isPlatonicValid;

              return (
                <>
                  {!isFormValid && (
                    <div className="rounded-xl border-2 border-amber-500 bg-amber-50 px-3.5 py-2.5 text-[11px] font-bold text-amber-950">
                      {!isNameValid
                        ? 'Enter your name (min 2 chars).'
                        : !isPhoneValid
                        ? `Enter your 10-digit mobile number (${memberPhone.replace(/\D/g, '').length}/10).`
                        : 'Confirm the platonic meetup checkbox above.'}
                    </div>
                  )}

                  <div className="flex gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={handlePrevStep}
                      className="rounded-2xl border-2 border-ink bg-white px-4 py-3 font-display text-xs font-black text-ink hover:bg-paper transition cursor-pointer"
                    >
                      Edit Plan
                    </button>
                    <button
                      type="button"
                      onClick={handleFinalBookingAndPayment}
                      disabled={isSubmitting || !isFormValid}
                      className="flex-1 flex items-center justify-center gap-2 rounded-2xl border-3 border-ink bg-lime text-ink py-3 font-display text-sm font-black shadow-brutal hover:bg-sunny transition btn-press cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin text-ink" />
                          <span>Opening Razorpay...</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="h-4 w-4 text-emerald-800" />
                          <span>Pay ₹{price.totalPayable} &amp; Book</span>
                        </>
                      )}
                    </button>
                  </div>
                </>
              );
            })()}
          </motion.div>
        )}
        </AnimatePresence>
      </main>

      <Footer />
    </div>
  );
}
