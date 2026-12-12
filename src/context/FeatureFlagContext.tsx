import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { FeatureFlagRow, PlatformSettingsRow } from '../types/database';

interface FeatureFlagContextValue {
  flags: FeatureFlagRow[];
  platformSettings: PlatformSettingsRow | null;
  loading: boolean;
  isFeatureEnabled: (key: string) => boolean;
  isFeatureInMaintenance: (key: string) => boolean;
  refreshFlags: () => Promise<void>;
}

const FeatureFlagContext = createContext<FeatureFlagContextValue | undefined>(undefined);

export function FeatureFlagProvider({ children }: { children: React.ReactNode }) {
  const [flags, setFlags] = useState<FeatureFlagRow[]>([]);
  const [platformSettings, setPlatformSettings] = useState<PlatformSettingsRow | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshFlags = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    const [flagsRes, settingsRes] = await Promise.all([
      supabase.from('feature_flags').select('*').order('label'),
      supabase.from('platform_settings').select('*').limit(1).maybeSingle(),
    ]);

    if (!flagsRes.error && flagsRes.data) {
      setFlags(flagsRes.data as FeatureFlagRow[]);
    }
    if (!settingsRes.error && settingsRes.data) {
      setPlatformSettings(settingsRes.data as PlatformSettingsRow);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    refreshFlags();
  }, [refreshFlags]);

  const isFeatureEnabled = (key: string) => {
    const found = flags.find((f) => f.feature_key === key);
    return found ? found.enabled : true;
  };

  const isFeatureInMaintenance = (key: string) => {
    if (platformSettings?.maintenance_mode) return true;
    const found = flags.find((f) => f.feature_key === key);
    return found ? found.maintenance_mode : false;
  };

  return (
    <FeatureFlagContext.Provider
      value={{
        flags,
        platformSettings,
        loading,
        isFeatureEnabled,
        isFeatureInMaintenance,
        refreshFlags,
      }}
    >
      {children}
    </FeatureFlagContext.Provider>
  );
}

export function useFeatureFlags() {
  const ctx = useContext(FeatureFlagContext);
  if (!ctx) throw new Error('useFeatureFlags must be used within FeatureFlagProvider');
  return ctx;
}
