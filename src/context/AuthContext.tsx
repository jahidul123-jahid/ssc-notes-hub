import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { OWNER_CONFIG } from '../firebase/config';
import { getSupabaseClient } from '../supabase/config';

// ==========================================================
// Owner authentication — backed ONLY by Supabase Auth.
// No passwords, PINs or secrets live in this file or the bundle.
// - Password check happens on Supabase's servers.
// - 2FA uses Supabase's built-in TOTP MFA (Google Authenticator).
// - The database (RLS) independently verifies the owner's JWT,
//   so faking localStorage on the client grants nothing.
// ==========================================================

export interface TotpSetupData {
  factorId: string;
  secret: string;
  qrCodeUrl: string;
}

interface AuthContextType {
  isOwner: boolean;
  ownerName: string;
  ownerEmail: string;
  loading: boolean;
  loginAttemptsLeft: number;
  lockoutRemainingSeconds: number;
  loginAsOwner: (email: string, pass: string) => Promise<{ success: boolean; error?: string; require2FA?: boolean }>;
  logout: () => Promise<void>;
  verify2FA: (otp: string) => Promise<{ success: boolean; error?: string }>;
  is2FAEnabled: boolean;
  setup2FA: () => Promise<{ data?: TotpSetupData; error?: string }>;
  enable2FA: (factorId: string, code: string) => Promise<{ success: boolean; error?: string }>;
  disable2FA: () => Promise<{ success: boolean; error?: string }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const RATE_LIMIT_KEY = 'ssc_hub_admin_rate_limit_v3';
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000;

const ownerEmailLower = () => OWNER_CONFIG.email.trim().toLowerCase();

// Remove leftovers of the old insecure client-side session system
function purgeLegacyKeys() {
  try {
    [
      'ssc_hub_secure_admin_session_persistent_v1',
      'ssc_hub_admin_rate_limit_v2',
      'ssc_hub_totp_secret_v1',
      'ssc_hub_totp_enabled_v1',
      'ssc_vault_gate_unlocked'
    ].forEach(k => {
      localStorage.removeItem(k);
      sessionStorage.removeItem(k);
    });
    sessionStorage.removeItem('ssc_hub_pending_2fa_v2');
  } catch {
    // storage unavailable
  }
}

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isOwner, setIsOwner] = useState(false);
  const [loading, setLoading] = useState(true);
  const [is2FAEnabled, setIs2FAEnabled] = useState(false);
  const [loginAttemptsLeft, setLoginAttemptsLeft] = useState(MAX_FAILED_ATTEMPTS);
  const [lockoutRemainingSeconds, setLockoutRemainingSeconds] = useState(0);

  const getRateLimit = useCallback((): { attempts: number; lockUntil: number } => {
    try {
      const raw = localStorage.getItem(RATE_LIMIT_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return { attempts: 0, lockUntil: 0 };
  }, []);

  const setRateLimit = useCallback((attempts: number, lockUntil: number) => {
    try {
      localStorage.setItem(RATE_LIMIT_KEY, JSON.stringify({ attempts, lockUntil }));
    } catch {
      // ignore
    }
  }, []);

  // Decide owner status from the real Supabase session
  const refreshOwnerState = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setIsOwner(false);
      setLoading(false);
      return;
    }
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const email = session?.user?.email?.toLowerCase() || '';
      if (!session || email !== ownerEmailLower()) {
        setIsOwner(false);
        setIs2FAEnabled(false);
        return;
      }
      const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      const mfaEnabled = aal?.nextLevel === 'aal2';
      setIs2FAEnabled(mfaEnabled);
      // If 2FA is enrolled, the session must be upgraded to aal2 first
      setIsOwner(!mfaEnabled || aal?.currentLevel === 'aal2');
    } catch {
      setIsOwner(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    purgeLegacyKeys();
    refreshOwnerState();
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      // Defer so we never call Supabase inside its own callback
      setTimeout(() => { refreshOwnerState(); }, 0);
    });
    return () => sub.subscription.unsubscribe();
  }, [refreshOwnerState]);

  // Lockout countdown
  useEffect(() => {
    const tick = () => {
      const rl = getRateLimit();
      const now = Date.now();
      if (rl.lockUntil > now) {
        setLockoutRemainingSeconds(Math.ceil((rl.lockUntil - now) / 1000));
        setLoginAttemptsLeft(0);
      } else {
        setLockoutRemainingSeconds(0);
        setLoginAttemptsLeft(Math.max(0, MAX_FAILED_ATTEMPTS - rl.attempts));
      }
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [getRateLimit]);

  const logout = useCallback(async () => {
    const supabase = getSupabaseClient();
    try {
      await supabase?.auth.signOut();
    } catch {
      // ignore
    }
    setIsOwner(false);
  }, []);

  const loginAsOwner = async (email: string, pass: string) => {
    const now = Date.now();
    const rl = getRateLimit();
    if (rl.lockUntil > now) {
      const mins = Math.ceil((rl.lockUntil - now) / 60000);
      return { success: false, error: `অনেকবার ভুল চেষ্টার কারণে লগইন ${mins} মিনিটের জন্য বন্ধ।` };
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      return { success: false, error: 'সার্ভারের সাথে সংযোগ নেই। পরে চেষ্টা করুন।' };
    }

    const normalizedEmail = email.trim().toLowerCase();
    const fail = () => {
      const attempts = rl.attempts + 1;
      const lockUntil = attempts >= MAX_FAILED_ATTEMPTS ? now + LOCKOUT_DURATION_MS : 0;
      setRateLimit(lockUntil ? 0 : attempts, lockUntil);
      return { success: false, error: 'ইমেইল বা পাসওয়ার্ড সঠিক নয়।' };
    };

    if (normalizedEmail !== ownerEmailLower()) return fail();

    const { data, error } = await supabase.auth.signInWithPassword({ email: normalizedEmail, password: pass });
    if (error || !data.session) {
      if (error?.message?.toLowerCase().includes('email not confirmed')) {
        return { success: false, error: 'Supabase-এ ইমেইলটি এখনো কনফার্ম করা হয়নি।' };
      }
      return fail();
    }

    setRateLimit(0, 0);
    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal?.nextLevel === 'aal2' && aal.currentLevel !== 'aal2') {
      return { success: false, require2FA: true };
    }
    await refreshOwnerState();
    return { success: true };
  };

  const verify2FA = async (otp: string) => {
    const supabase = getSupabaseClient();
    if (!supabase) return { success: false, error: 'সার্ভারের সাথে সংযোগ নেই।' };
    const { data: factors, error: fErr } = await supabase.auth.mfa.listFactors();
    const factor = factors?.totp?.find(f => f.status === 'verified');
    if (fErr || !factor) return { success: false, error: '২FA সেটআপ পাওয়া যায়নি।' };
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code: otp.trim() });
    if (error) return { success: false, error: 'ভুল কোড। Authenticator অ্যাপের বর্তমান ৬ ডিজিটের কোড দিন।' };
    await refreshOwnerState();
    return { success: true };
  };

  const setup2FA = async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return { error: 'সার্ভারের সাথে সংযোগ নেই।' };
    // Clean any half-finished enrollment first
    const { data: existing } = await supabase.auth.mfa.listFactors();
    for (const f of existing?.all || []) {
      if (f.status === 'unverified') await supabase.auth.mfa.unenroll({ factorId: f.id });
    }
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'SSC Note Box Admin' });
    if (error || !data) return { error: error?.message || '২FA সেটআপ শুরু করা যায়নি।' };
    return { data: { factorId: data.id, secret: data.totp.secret, qrCodeUrl: data.totp.qr_code } };
  };

  const enable2FA = async (factorId: string, code: string) => {
    const supabase = getSupabaseClient();
    if (!supabase) return { success: false, error: 'সার্ভারের সাথে সংযোগ নেই।' };
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: code.trim() });
    if (error) return { success: false, error: 'ভুল কোড! অ্যাপের বর্তমান ৬ ডিজিটের কোড দিন।' };
    await refreshOwnerState();
    return { success: true };
  };

  const disable2FA = async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return { success: false, error: 'সার্ভারের সাথে সংযোগ নেই।' };
    const { data } = await supabase.auth.mfa.listFactors();
    for (const f of data?.totp || []) {
      const { error } = await supabase.auth.mfa.unenroll({ factorId: f.id });
      if (error) return { success: false, error: error.message };
    }
    await refreshOwnerState();
    return { success: true };
  };

  return (
    <AuthContext.Provider
      value={{
        isOwner,
        ownerName: OWNER_CONFIG.name,
        ownerEmail: OWNER_CONFIG.email,
        loading,
        loginAttemptsLeft,
        lockoutRemainingSeconds,
        loginAsOwner,
        logout,
        verify2FA,
        is2FAEnabled,
        setup2FA,
        enable2FA,
        disable2FA
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
