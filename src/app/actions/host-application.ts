'use server';

import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { uploadHostAvatar } from '@/lib/cloudinary';
import { getSession, setSessionCookie } from '@/lib/session';
import { HOST_REGISTRATION_FEE } from '@/lib/data';
import { HostPackTier } from '@/types';
import { verifyRazorpaySignature, isValidUpiId, ensureRazorpayXContactAndUpiFundAccount } from '@/lib/razorpay';
import { creditCoins } from '@/lib/wallet';
import { isCustomHostPhoto } from '@/lib/avatar';
import { CoinTransactionType } from '@prisma/client';

export interface SubmitHostApplicationInput {
  fullName: string;
  displayName?: string;
  phone?: string;
  gender?: string;
  age?: number | string;
  city: string;
  locality?: string;
  travelRadiusKm?: number;
  bio: string;
  hourlyRate: number;
  activities: string[];
  spokenLanguages?: string[];
  availabilitySlots?: string[];
  preferredVenues?: string[];
  upiId?: string;
  packTier?: HostPackTier;
  avatarImage?: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
}

export async function submitHostApplicationAction(input: SubmitHostApplicationInput) {
  try {
    const session = await getSession();
    const cleanedInputPhone = String(input.phone || '').replace(/\D/g, '').slice(-10);
    const resolvedPhone =
      session?.phone || (cleanedInputPhone.length === 10 ? `+91${cleanedInputPhone}` : '');
    if (!session?.userId) {
      return {
        success: false,
        error: 'Please Continue with Google (sign in) before applying.',
      };
    }

    if (!input.fullName?.trim() || !input.city?.trim()) {
      return { success: false, error: 'Full name and city are required.' };
    }

    const numericAge = parseInt(String(input.age || '24'), 10);
    if (isNaN(numericAge) || numericAge < 18 || numericAge > 70) {
      return { success: false, error: 'Hosts must be between 18 and 70 years old.' };
    }

    const packTier: HostPackTier = HOST_REGISTRATION_FEE.tier;
    const packOption = {
      tier: HOST_REGISTRATION_FEE.tier,
      name: HOST_REGISTRATION_FEE.name,
      basePrice: HOST_REGISTRATION_FEE.basePrice,
      taxesAndCharges: HOST_REGISTRATION_FEE.taxesAndCharges,
      price: HOST_REGISTRATION_FEE.totalPrice,
      durationDays: HOST_REGISTRATION_FEE.durationDays,
      promoCoins: HOST_REGISTRATION_FEE.promoCoins,
    };

    // Verify Razorpay signature for host package checkout
    const orderId = String(input.razorpayOrderId || '');
    const paymentId = String(input.razorpayPaymentId || '');
    if (!paymentId) {
      return {
        success: false,
        error: 'Host package payment is required to publish your companion profile.',
      };
    }

    const sigCheck = verifyRazorpaySignature(orderId, paymentId, input.razorpaySignature);
    if (!sigCheck.isValid) {
      return {
        success: false,
        error: sigCheck.reason || 'Payment verification failed. Please retry payment.',
      };
    }

    const cleanDisplayName =
      input.displayName?.trim() || input.fullName.trim().split(' ')[0] || 'Verified Host';
    const lastInitial = input.fullName.trim().split(' ').slice(-1)[0]?.charAt(0) || 'H';
    const masked = `${cleanDisplayName} ${lastInitial}***`;

    // Profile photo is optional; if not uploaded, keep empty so UI shows name initial + short gender
    let avatarUrl = '';
    let blurredAvatarUrl = '';

    if (input.avatarImage && input.avatarImage.startsWith('data:')) {
      try {
        const avatarRes = await uploadHostAvatar(input.avatarImage);
        avatarUrl = avatarRes.avatarUrl;
        blurredAvatarUrl = avatarRes.blurredAvatarUrl;
      } catch (uploadErr) {
        console.warn('[CLOUDINARY AVATAR FALLBACK]:', uploadErr);
        avatarUrl = input.avatarImage;
        blurredAvatarUrl = input.avatarImage;
      }
    } else if (input.avatarImage && isCustomHostPhoto(input.avatarImage)) {
      avatarUrl = input.avatarImage.trim();
      blurredAvatarUrl = avatarUrl;
    }

    // Resolve or create City
    const citySlug = input.city.toLowerCase().trim().replace(/\s+/g, '-');
    let cityRecord = await prisma.city.findFirst({
      where: {
        OR: [{ slug: citySlug }, { name: { equals: input.city.trim(), mode: 'insensitive' } }],
      },
    });

    if (!cityRecord) {
      cityRecord = await prisma.city.create({
        data: {
          name: input.city.trim().charAt(0).toUpperCase() + input.city.trim().slice(1),
          slug: citySlug,
          state: 'India',
        },
      });
    }

    // Locate the authenticated user record (never create or hijack another phone's account)
    const existingUser = await prisma.user.findUnique({
      where: { id: session.userId },
      include: { companion: true },
    });

    if (!existingUser) {
      return {
        success: false,
        error: 'Your session account could not be found. Please sign in again.',
      };
    }

    const resolvedLegalName =
      input.fullName?.trim().length >= 2
        ? input.fullName.trim()
        : existingUser.name && existingUser.name !== 'Member'
        ? existingUser.name
        : 'Verified Host';

    let phoneToAssignToUser: string | null = null;
    if (!existingUser.phone && resolvedPhone) {
      const phoneOwner = await prisma.user.findUnique({
        where: { phone: resolvedPhone },
        select: { id: true },
      });
      if (!phoneOwner || phoneOwner.id === existingUser.id) {
        phoneToAssignToUser = resolvedPhone;
      }
    }

    const updatedUser = await prisma.user.update({
      where: { id: existingUser.id },
      data: {
        name: resolvedLegalName,
        ...(phoneToAssignToUser ? { phone: phoneToAssignToUser } : {}),
        role: 'COMPANION',
        isKycVerified: true,
        onboardingCompleted: true,
        gender: input.gender || existingUser.gender || 'female',
        city: cityRecord.slug || existingUser.city || 'bengaluru',
        area: input.locality?.trim() || existingUser.area || null,
        bio: existingUser.bio || input.bio.trim() || null,
        ...(avatarUrl ? { avatarUrl } : {}),
      },
    });

    const packExpiresAt = new Date(Date.now() + packOption.durationDays * 24 * 60 * 60 * 1000);
    const availabilitySlots =
      input.availabilitySlots && input.availabilitySlots.length > 0
        ? input.availabilitySlots
        : ['Weekdays (Mon-Fri)', 'Weekends (Sat-Sun)'];
    const preferredVenues =
      input.preferredVenues && input.preferredVenues.length > 0
        ? input.preferredVenues
        : ['Artisan Coffee Shops', 'Open Promenades & Parks'];

    const safeRate = Math.min(1299, Math.max(399, Number(input.hourlyRate) || 499));
    const spokenLanguages =
      input.spokenLanguages && input.spokenLanguages.length > 0
        ? input.spokenLanguages
        : ['English', 'Hindi'];
    const acceptedActivities =
      input.activities && input.activities.length > 0
        ? input.activities
        : ['Coffee & Conversations', 'City Walk'];

    const cleanUpiId = String(input.upiId || '').trim();
    if (cleanUpiId && !isValidUpiId(cleanUpiId)) {
      return { success: false, error: 'Please provide a valid Payout UPI ID (e.g. name@okaxis).' };
    }

    let razorpayContactId: string | null = existingUser.companion?.razorpayContactId || null;
    let razorpayFundAccountId: string | null = existingUser.companion?.razorpayFundAccountId || null;
    if (cleanUpiId) {
      const sameUpi = existingUser.companion?.upiId === cleanUpiId;
      const faSetup = await ensureRazorpayXContactAndUpiFundAccount({
        userId: existingUser.id,
        name: input.fullName.trim(),
        email: existingUser.email,
        phone: existingUser.phone || resolvedPhone,
        upiId: cleanUpiId,
        existingContactId: razorpayContactId,
        existingFundAccountId: sameUpi ? razorpayFundAccountId : null,
      }).catch(() => ({ success: false as const }));
      if (faSetup.success) {
        razorpayContactId = faSetup.contactId || razorpayContactId;
        razorpayFundAccountId = faSetup.fundAccountId || razorpayFundAccountId;
      } else if (!sameUpi) {
        razorpayFundAccountId = null;
      }
    }

    // Save HostApplication record (HostApplication.phone column stays populated cleanly for legacy & Google applicants)
    const application = await prisma.hostApplication.create({
      data: {
        phone: existingUser.phone || resolvedPhone || existingUser.email || session.userId,
        fullName: input.fullName.trim(),
        city: cityRecord.name,
        locality: input.locality?.trim() || null,
        travelRadiusKm: input.travelRadiusKm || 10,
        hourlyRate: safeRate,
        platonicAgreed: true,
        safetyPledgeAgreed: true,
        availabilitySlots,
        preferredVenues,
        packTier: packOption.tier,
        upiId: cleanUpiId || null,
        razorpayOrderId: orderId || null,
        razorpayPaymentId: paymentId,
        selfieVideoUrl: avatarUrl,
        registrationFee: packOption.basePrice,
        gstAmount: packOption.taxesAndCharges,
        totalAmountPaid: packOption.price,
        applicationFeePaid: true,
        paymentId,
        screeningStatus: 'APPROVED',
      },
    });

    // Upsert Companion profile
    const companion = await prisma.companion.upsert({
      where: { userId: existingUser.id },
      update: {
        displayName: cleanDisplayName,
        maskedName: masked,
        age: numericAge,
        gender: input.gender || 'female',
        avatarUrl,
        blurredAvatarUrl,
        cityId: cityRecord.id,
        locality: input.locality?.trim() || null,
        travelRadiusKm: input.travelRadiusKm || 10,
        bio: input.bio.trim(),
        shortBio: input.bio.trim().slice(0, 115),
        hourlyRate: safeRate,
        spokenLanguages,
        acceptedActivities,
        availabilitySlots,
        preferredVenues,
        ...(cleanUpiId ? { upiId: cleanUpiId } : {}),
        ...(razorpayContactId ? { razorpayContactId } : {}),
        ...(razorpayFundAccountId !== undefined ? { razorpayFundAccountId } : {}),
        hostPackTier: packOption.tier,
        hostPackExpiresAt: packExpiresAt,
        photoVerified: true,
        isAvailable: true,
      },
      create: {
        userId: existingUser.id,
        displayName: cleanDisplayName,
        maskedName: masked,
        age: numericAge,
        gender: input.gender || 'female',
        avatarUrl,
        blurredAvatarUrl,
        cityId: cityRecord.id,
        locality: input.locality?.trim() || null,
        travelRadiusKm: input.travelRadiusKm || 10,
        bio: input.bio.trim(),
        shortBio: input.bio.trim().slice(0, 115),
        hourlyRate: safeRate,
        spokenLanguages,
        acceptedActivities,
        availabilitySlots,
        preferredVenues,
        upiId: cleanUpiId || null,
        razorpayContactId,
        razorpayFundAccountId,
        hostPackTier: packOption.tier,
        hostPackExpiresAt: packExpiresAt,
        photoVerified: true,
        ratingAverage: 5.0,
        totalReviews: 0,
        completedMeetups: 0,
        isAvailable: true,
      },
    });

    // Record 100% platform revenue transaction for one-time Host Registration (126.27 + 22.73 GST = 149 INR)
    await prisma.transaction.create({
      data: {
        userId: existingUser.id,
        type: 'HOST_REGISTRATION',
        amount: packOption.price,
        feeAmount: packOption.taxesAndCharges,
        netAmount: packOption.basePrice,
        gateway: 'RAZORPAY',
        gatewayTransactionId: paymentId,
        notes: 'One-time Host Registration (100% Platform Revenue)',
        isTest: paymentId.startsWith('pay_mock_') || orderId.startsWith('order_dev_'),
        status: 'SUCCESS',
      },
    }).catch((err) => console.warn('[HOST TX WARN]:', err));

    if (packOption.promoCoins > 0) {
      const existingPromo = await prisma.coinTransaction.findFirst({
        where: { userId: existingUser.id, referenceId: `host_pack_${paymentId}` },
      });
      if (!existingPromo) {
        await creditCoins({
          userId: existingUser.id,
          amount: packOption.promoCoins,
          type: CoinTransactionType.TOPUP_BONUS,
          description: `${packOption.name} welcome bonus (+${packOption.promoCoins} Coins)`,
          referenceId: `host_pack_${paymentId}`,
        }).catch((err) => console.warn('[HOST PROMO COINS WARN]:', err));
      }
    }

    await setSessionCookie({
      userId: updatedUser.id,
      phone: updatedUser.phone || session.phone || "",
      phoneVerified: Boolean(
        (updatedUser.phone || session.phone) &&
          (session.phoneVerified || (!updatedUser.emailVerified && !updatedUser.googleId))
      ),
      email: updatedUser.email || null,
      name: updatedUser.name || cleanDisplayName,
      role: 'COMPANION',
      activeRole: 'host',
      avatarUrl,
      isUnlocked: Boolean(updatedUser.isUnlocked),
      activePassTier: updatedUser.activePassTier,
      passExpiresAt: updatedUser.passExpiresAt ? updatedUser.passExpiresAt.toISOString() : null,
    });

    try {
      revalidatePath('/explore');
      revalidatePath('/companions');
      revalidatePath('/become-a-companion');
      revalidatePath('/companion/dashboard');
    } catch {}

    return {
      success: true,
      applicationId: application.id,
      companionId: companion.id,
      companionName: companion.displayName,
      packName: packOption.name,
    };
  } catch (error) {
    console.error('[SUBMIT HOST APPLICATION ERROR]:', error);
    return {
      success: false,
      error: 'Failed to submit host application. Please check your details and try again.',
    };
  }
}
