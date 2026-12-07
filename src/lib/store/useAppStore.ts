'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export interface User {
  id: string;
  phone: string;
  phoneVerified?: boolean;
  email?: string | null;
  name?: string;
  avatarUrl?: string | null;
  role?: 'MEMBER' | 'COMPANION' | 'ADMIN' | string;
  activeRole: 'member' | 'host' | 'admin';
  accountStatus: string;
  coinBalance?: number;
  creditBalance?: number;
  walletBalance?: number;
  referralCode?: string | null;
  isUnlocked?: boolean;
  activePassTier?: string | null;
  passExpiresAt?: string | null;
  city?: string | null;
  area?: string | null;
  bio?: string | null;
  gender?: string | null;
  emergencyContact?: string | null;
  onboardingCompleted?: boolean;
}

export interface MemberProfile {
  id: string;
  fullName: string;
  phone?: string;
  gender?: 'female' | 'male' | 'other' | string;
  city: string;
  area?: string;
  bio?: string;
  avatarUrl?: string;
  emergencyContact?: string;
  onboardingCompleted: boolean;
}

export interface HostProfile {
  id: string;
  userId?: string;
  displayName: string;
  age?: number;
  gender?: string;
  city?: string;
  citySlug?: string;
  area?: string;
  bio?: string;
  tagline?: string;
  avatarUrl?: string;
  hourlyRate?: number;
  locality?: string;
  travelRadiusKm?: number;
  spokenLanguages?: string[];
  acceptedActivities?: string[];
  availabilitySlots?: string[];
  preferredVenues?: string[];
  hostPackTier?: string | null;
  hostPackExpiresAt?: string | null;
  hostLevel?: 'NEW' | 'RISING' | 'TOP' | string;
  completedMeetups?: number;
  ratingAverage?: number;
  totalReviews?: number;
  photoVerified?: boolean;
  verificationStatus: 'not_applied' | 'pending' | 'approved' | 'rejected';
  isFreeToday: boolean;
  walletBalance: number;
  upiId?: string;
}

export interface AppState {
  user: User | null;
  memberProfile: MemberProfile | null;
  hostProfile: HostProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isHydrated: boolean;
  activeRole: 'member' | 'host';

  // Synchronous State Modifiers
  setIsHydrated: (isHydrated: boolean) => void;
  setAuth: (payload: {
    user: User | null;
    memberProfile?: MemberProfile | null;
    hostProfile?: HostProfile | null;
  }) => void;
  setMemberProfile: (profile: MemberProfile | null) => void;
  setHostProfile: (profile: HostProfile | null) => void;
  setIsLoading: (loading: boolean) => void;
  upgradeToHost: (hostProfile: HostProfile) => void;

  // Async API Operations
  refreshSession: () => Promise<void>;
  switchRole: (targetRole: 'member' | 'host') => Promise<boolean>;
  logout: () => Promise<void>;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      user: null,
      memberProfile: null,
      hostProfile: null,
      isAuthenticated: false,
      isLoading: true,
      isHydrated: false,
      activeRole: 'member',

      setIsHydrated: (isHydrated) => set({ isHydrated }),

      setAuth: ({ user, memberProfile = null, hostProfile = null }) => {
        set({
          user,
          memberProfile: memberProfile ?? null,
          hostProfile: hostProfile ?? null,
          isAuthenticated: !!user,
          activeRole: (user?.activeRole as 'member' | 'host') || 'member',
          isLoading: false,
        });
      },

      setMemberProfile: (memberProfile) => set({ memberProfile }),

      setHostProfile: (hostProfile) => set({ hostProfile }),

      setIsLoading: (isLoading) => set({ isLoading }),

      upgradeToHost: (hostProfile) => {
        set((state) => ({
          hostProfile,
          activeRole: 'host',
          user: state.user ? { ...state.user, activeRole: 'host' } : null,
        }));
      },

      refreshSession: async () => {
        try {
          const res = await fetch('/api/auth/me', {
            method: 'GET',
            headers: { 'Cache-Control': 'no-cache' },
          });
          if (res.ok) {
            const data = await res.json();
            if ((data.authenticated || data.isAuthenticated) && data.user) {
              const u = data.user;
              const role = (u.activeRole || (u.role?.toLowerCase() === 'companion' ? 'host' : 'member')) as 'member' | 'host';
              const userObj: User = {
                id: u.id,
                phone: u.phone,
                phoneVerified: Boolean(u.phoneVerified),
                email: u.email,
                name: u.name,
                avatarUrl: u.avatarUrl || data.hostProfile?.avatarUrl || data.memberProfile?.avatarUrl || null,
                role: u.role || (role === 'host' ? 'COMPANION' : 'MEMBER'),
                activeRole: role,
                accountStatus: 'active',
                coinBalance: u.coinBalance ?? 50,
                creditBalance: u.creditBalance ?? 50,
                walletBalance: u.walletBalance ?? 0,
                referralCode: u.referralCode || null,
                isUnlocked: Boolean(u.isUnlocked),
                activePassTier: u.activePassTier || null,
                passExpiresAt: u.passExpiresAt || null,
                city: data.memberProfile?.city || u.city || null,
                area: data.memberProfile?.area || u.area || null,
                bio: data.memberProfile?.bio || u.bio || null,
                gender: data.memberProfile?.gender || u.gender || null,
                emergencyContact: data.memberProfile?.emergencyContact || u.emergencyContact || null,
                onboardingCompleted: data.memberProfile?.onboardingCompleted ?? u.onboardingCompleted ?? false,
              };
              const memProfile: MemberProfile = data.memberProfile || {
                id: u.id,
                fullName: u.name || 'Member',
                phone: u.phone || '',
                city: 'bengaluru',
                onboardingCompleted: true,
              };
              set({
                user: userObj,
                memberProfile: memProfile,
                hostProfile: data.hostProfile || null,
                isAuthenticated: true,
                activeRole: role,
                isLoading: false,
              });
              return;
            }
          }
          set({
            user: null,
            memberProfile: null,
            hostProfile: null,
            isAuthenticated: false,
            activeRole: 'member',
            isLoading: false,
          });
        } catch (err) {
          console.error('Failed to restore session via Zustand:', err);
          set({
            user: null,
            memberProfile: null,
            hostProfile: null,
            isAuthenticated: false,
            activeRole: 'member',
            isLoading: false,
          });
        }
      },

      switchRole: async (targetRole: 'member' | 'host') => {
        try {
          const res = await fetch('/api/auth/switch-role', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ role: targetRole === 'host' ? 'COMPANION' : 'MEMBER' }),
          });
          if (!res.ok) {
            return false;
          }
          set((state) => ({
            activeRole: targetRole,
            user: state.user
              ? {
                  ...state.user,
                  activeRole: targetRole,
                  role: targetRole === 'host' ? 'COMPANION' : 'MEMBER',
                }
              : null,
          }));
          return true;
        } catch (err) {
          console.error('Switch role error:', err);
          return false;
        }
      },

      logout: async () => {
        set({
          user: null,
          memberProfile: null,
          hostProfile: null,
          isAuthenticated: false,
          activeRole: 'member',
          isLoading: false,
        });
        if (typeof window !== 'undefined') {
          try {
            localStorage.removeItem('companio-auth-storage');
            localStorage.removeItem('meetzy_saved_companions');
            sessionStorage.clear();
          } catch {}
          // Expire any legacy host-only cookie quickly (capped at 350ms so UI never hangs),
          // then navigate straight through /api/auth/logout to expire `.meetzy.club` and open /login.
          await Promise.race([
            fetch('/api/auth/logout?scope=host', {
              method: 'POST',
              credentials: 'include',
              cache: 'no-store',
            }).catch(() => undefined),
            new Promise((resolve) => setTimeout(resolve, 350)),
          ]);
          window.location.replace('/api/auth/logout?next=%2Flogin');
          return;
        }
        try {
          await fetch('/api/auth/logout', {
            method: 'POST',
            credentials: 'include',
            cache: 'no-store',
          });
        } catch (err) {
          console.error('Logout error:', err);
        }
      },
    }),
    {
      name: 'companio-auth-storage',
      storage: createJSONStorage(() => (typeof window !== 'undefined' ? localStorage : {
        getItem: () => null,
        setItem: () => {},
        removeItem: () => {},
      })),
      partialize: (state) => ({
        user: state.user,
        memberProfile: state.memberProfile,
        hostProfile: state.hostProfile,
        isAuthenticated: state.isAuthenticated,
        activeRole: state.activeRole,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.setIsHydrated(true);
        }
      },
    }
  )
);
