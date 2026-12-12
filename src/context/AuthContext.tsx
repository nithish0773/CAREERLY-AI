import React, { createContext, useCallback, useEffect, useRef, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { ProfileRow, UserRole } from '../types/database';
import { recordAuditLog } from '../utils/adminAudit';

export interface AuthResult {
  error: string | null;
  requiresEmailVerification?: boolean;
  role?: UserRole | null;
}

export interface AuthContextValue {
  user: User | null;
  session: Session | null;
  profile: ProfileRow | null;
  loading: boolean;
  profileLoading: boolean;
  signingOut: boolean;
  isConfigured: boolean;
  signUp: (fullName: string, email: string, password: string) => Promise<AuthResult>;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signInAsAdmin: (email: string, password: string) => Promise<AuthResult>;
  signInWithGoogle: () => Promise<AuthResult>;
  isAdmin: boolean;
  signOut: (afterSignOut?: () => void) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<AuthResult>;
  updatePassword: (newPassword: string) => Promise<AuthResult>;
  updateProfile: (
    updates: Partial<
      Pick<
        ProfileRow,
        'full_name' | 'branch' | 'semester' | 'target_company' | 'target_role' | 'recruiter_visible'
      >
    >
  ) => Promise<AuthResult>;
  refreshProfile: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const activeFetchIdRef = useRef(0);
  const inFlightRef = useRef<{ userId: string; promise: Promise<ProfileRow | null> } | null>(null);

  const fetchProfile = useCallback((authUser: User): Promise<ProfileRow | null> => {
    if (!supabase) return Promise.resolve(null);

    // Deduplicate concurrent profile fetches for the same user
    if (inFlightRef.current && inFlightRef.current.userId === authUser.id) {
      return inFlightRef.current.promise;
    }

    const fetchId = ++activeFetchIdRef.current;
    setProfileLoading(true);

    const promise = (async (): Promise<ProfileRow | null> => {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', authUser.id)
          .maybeSingle();

        if (fetchId !== activeFetchIdRef.current) return null;

        if (!error && data) {
          const row = data as ProfileRow;
          setProfile(row);
          return row;
        }

        // Fallback for OAuth users if profile row was not yet created by trigger
        if (!error && !data && authUser.email) {
          const metaName =
            (authUser.user_metadata?.full_name as string | undefined) ||
            (authUser.user_metadata?.name as string | undefined) ||
            authUser.email.split('@')[0];

          const { data: inserted } = await supabase
            .from('profiles')
            .upsert(
              {
                id: authUser.id,
                full_name: metaName.trim() || 'Student',
                email: authUser.email,
                role: 'student',
              },
              { onConflict: 'id', ignoreDuplicates: true }
            )
            .select('*')
            .maybeSingle();

          if (fetchId !== activeFetchIdRef.current) return null;

          if (inserted) {
            const row = inserted as ProfileRow;
            setProfile(row);
            return row;
          }
        }
        return null;
      } finally {
        if (inFlightRef.current?.userId === authUser.id) {
          inFlightRef.current = null;
        }
        if (fetchId === activeFetchIdRef.current) {
          setProfileLoading(false);
        }
      }
    })();

    inFlightRef.current = { userId: authUser.id, promise };
    return promise;
  }, []);

  // 1. Subscribe to auth state changes WITHOUT calling Supabase queries inside the callback.
  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        setSession(data.session);
        setUser(data.session?.user ?? null);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;
      if (event === 'SIGNED_OUT' || !nextSession) {
        activeFetchIdRef.current += 1;
        inFlightRef.current = null;
        setSession(null);
        setUser(null);
        setProfile(null);
        setProfileLoading(false);
        return;
      }
      setSession(nextSession);
      setUser(nextSession.user);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  // 2. Fetch profile cleanly outside the auth lock whenever the authenticated user ID changes.
  useEffect(() => {
    if (!user) {
      setProfile(null);
      setProfileLoading(false);
      return;
    }
    fetchProfile(user);
  }, [user?.id, fetchProfile]);

  const signUp = async (fullName: string, email: string, password: string): Promise<AuthResult> => {
    if (!supabase) {
      return { error: 'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.' };
    }
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: fullName.trim() },
        },
      });
      if (error) return { error: error.message };

      if (data.user && data.session) {
        await supabase.from('profiles').upsert(
          {
            id: data.user.id,
            full_name: fullName.trim(),
            email: email.trim(),
            role: 'student',
          },
          { onConflict: 'id' }
        );
        await fetchProfile(data.user);
      }

      return {
        error: null,
        requiresEmailVerification: Boolean(data.user && !data.session),
      };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Registration failed.' };
    }
  };

  const signIn = async (email: string, password: string): Promise<AuthResult> => {
    if (!supabase) {
      return { error: 'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.' };
    }
    setProfile(null);
    inFlightRef.current = null;
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) return { error: error.message };
      let loadedRole: UserRole | null = null;
      if (data.user) {
        setSession(data.session);
        setUser(data.user);
        const p = await fetchProfile(data.user);
        loadedRole = p?.role ?? null;
      }
      return { error: null, role: loadedRole };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Sign in failed.' };
    }
  };

  const signInAsAdmin = async (email: string, password: string): Promise<AuthResult> => {
    if (!supabase) {
      return {
        error: 'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.',
      };
    }
    setProfile(null);
    inFlightRef.current = null;
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) return { error: error.message };
      if (!data.user) return { error: 'Authentication failed.' };

      setSession(data.session);
      setUser(data.user);
      const loadedProfile = await fetchProfile(data.user);
      if (!loadedProfile || loadedProfile.role !== 'admin') {
        activeFetchIdRef.current += 1;
        inFlightRef.current = null;
        await supabase.auth.signOut({ scope: 'local' });
        setProfile(null);
        setUser(null);
        setSession(null);
        setProfileLoading(false);
        return { error: 'Access denied. This account does not have administrator privileges.' };
      }
      if (loadedProfile.status === 'suspended' || loadedProfile.status === 'deleted') {
        activeFetchIdRef.current += 1;
        inFlightRef.current = null;
        await supabase.auth.signOut({ scope: 'local' });
        setProfile(null);
        setUser(null);
        setSession(null);
        setProfileLoading(false);
        return { error: 'This administrator account is currently suspended or deactivated.' };
      }
      recordAuditLog({
        adminId: loadedProfile.id,
        adminEmail: loadedProfile.email,
        action: 'admin.login',
        targetType: 'auth_session',
        targetId: loadedProfile.id,
        result: 'success',
      }).catch(() => {});

      return { error: null, role: 'admin' };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Admin authentication failed.' };
    }
  };

  const signInWithGoogle = async (): Promise<AuthResult> => {
    if (!supabase) {
      return {
        error: 'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.',
      };
    }
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/dashboard`,
        },
      });
      return { error: error ? error.message : null };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Google sign in failed.' };
    }
  };

  const signOut = async (afterSignOut?: () => void) => {
    setSigningOut(true);
    activeFetchIdRef.current += 1;
    inFlightRef.current = null;
    try {
      if (supabase) {
        // Use local scope with a safety timeout so logout never hangs on network latency
        await Promise.race([
          supabase.auth.signOut({ scope: 'local' }),
          new Promise((resolve) => setTimeout(resolve, 1500)),
        ]);
      }
    } finally {
      setProfile(null);
      setUser(null);
      setSession(null);
      setProfileLoading(false);
      setLoading(false);
      setSigningOut(false);
      afterSignOut?.();
    }
  };

  const sendPasswordReset = async (email: string): Promise<AuthResult> => {
    if (!supabase) {
      return { error: 'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.' };
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    return { error: error ? error.message : null };
  };

  const updatePassword = async (newPassword: string): Promise<AuthResult> => {
    if (!supabase) {
      return { error: 'Supabase is not configured.' };
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    return { error: error ? error.message : null };
  };

  const updateProfile: AuthContextValue['updateProfile'] = async (updates) => {
    if (!supabase || !user) {
      return { error: 'You must be signed in to update your profile.' };
    }
    const { error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', user.id);

    if (error) return { error: error.message };
    inFlightRef.current = null;
    await fetchProfile(user);
    return { error: null };
  };

  const refreshProfile = async () => {
    if (user) {
      inFlightRef.current = null;
      await fetchProfile(user);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        loading,
        profileLoading,
        signingOut,
        isConfigured: isSupabaseConfigured,
        signUp,
        signIn,
        signInAsAdmin,
        signInWithGoogle,
        isAdmin: profile?.role === 'admin',
        signOut,
        sendPasswordReset,
        updatePassword,
        updateProfile,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
